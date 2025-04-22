import uuid
from typing import Any

from fastapi import APIRouter, HTTPException
from sqlmodel import func, select

from app.api.deps import CurrentUser, SessionDep
from app.models import (
    Message,
    PaginatedResponse,
    Tag,
    TagCreate,
    TagPublic,
    TagUpdate,
)

router = APIRouter(prefix="/tags", tags=["tags"])


@router.get("/", response_model=PaginatedResponse[TagPublic])
def read_tags(
    session: SessionDep, current_user: CurrentUser, page: int = 1, page_size: int = 20
) -> Any:
    """
    Retrieve a list of tags sorted alphabetically.
    """

    offset = (page - 1) * page_size

    # Count the total number of tags

    if current_user.is_superuser or current_user.is_approved:
        count_statement = select(func.count()).select_from(Tag)
        count = session.exec(count_statement).one()
        statement = select(Tag).order_by(Tag.name.asc()).offset(offset).limit(page_size)
        tags = session.exec(statement).all()
    else:
        raise HTTPException(status_code=400, detail="Not enough permissions")

    if not tags:
        raise HTTPException(status_code=404, detail="Tags not found")

    return PaginatedResponse[TagPublic](
        total=count, page=page, page_size=page_size, items=tags
    )


@router.post("/", response_model=TagPublic)
def create_tag(*, session: SessionDep, current_user: CurrentUser, tag_in: TagCreate):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Only admins can create tags")
    tag = Tag(**tag_in.model_dump())
    session.add(tag)
    session.commit()
    session.refresh(tag)
    return tag


@router.put("/{id}", response_model=TagPublic)
def update_tag(
    *, session: SessionDep, current_user: CurrentUser, id: uuid.UUID, tag_in: TagUpdate
):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Only admins can edit tags")
    tag = session.get(Tag, id)
    if not tag:
        raise HTTPException(status_code=404, detail="Tag not found")
    tag.sqlmodel_update(tag_in.model_dump(exclude_unset=True))
    session.add(tag)
    session.commit()
    session.refresh(tag)
    return tag


@router.delete("/{id}")
def delete_tag(*, session: SessionDep, current_user: CurrentUser, id: uuid.UUID):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Only admins can delete tags")
    tag = session.get(Tag, id)
    if not tag:
        raise HTTPException(status_code=404, detail="Tag not found")
    session.delete(tag)
    session.commit()
    return Message(message="Tag deleted successfully")
