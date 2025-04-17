from typing import Any

from fastapi import APIRouter, HTTPException
from sqlmodel import func, select

from app.api.deps import CurrentUser, SessionDep
from app.models import Message, Tag, TagCreate, TagPublic, TagsPublic, TagUpdate

router = APIRouter(prefix="/tags", tags=["tags"])


@router.get("/", response_model=TagsPublic)
def read_tags(
    session: SessionDep,
    current_user: CurrentUser,
) -> Any:
    """
    Retrieve a list of tags sorted alphabetically.
    """

    # Count the total number of tags

    if current_user.is_superuser or current_user.is_approved:
        count_statement = select(func.count()).select_from(Tag)
        total = session.exec(count_statement).one()
        statement = select(Tag).order_by(Tag.name)
        tags = session.exec(statement).all()
    else:
        raise HTTPException(status_code=400, detail="Not enough permissions")

    if not tags:
        raise HTTPException(status_code=404, detail="Tags not found")

    return TagsPublic(count=total, data=tags)


@router.post("/", response_model=Tag)
def create_tag(*, session: SessionDep, current_user: CurrentUser, tag_in: TagCreate):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Only admins can create tags")
    tag = Tag(**tag_in.model_dump())
    session.add(tag)
    session.commit()
    session.refresh(tag)
    return tag


@router.put("/{id}", response_model=Tag)
def update_tag(
    *, session: SessionDep, current_user: CurrentUser, id: int, tag_in: TagUpdate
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
def delete_tag(*, session: SessionDep, current_user: CurrentUser, id: int):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Only admins can delete tags")
    tag = session.get(Tag, id)
    if not tag:
        raise HTTPException(status_code=404, detail="Tag not found")
    session.delete(tag)
    session.commit()
    return Message(message="Tag deleted successfully")
