import os
import uuid
from typing import Any

import magic
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from PIL import Image as PILImage
from sqlalchemy.orm import selectinload
from sqlmodel import func, select

from app.api.deps import CurrentUser, SessionDep
from app.core.config import fileconfs
from app.crud import delete_image
from app.models import (
    Message,
    PaginatedResponse,
    Tag,
    Work,
    WorkCreate,
    WorkPublic,
    WorkUpdate,
)

router = APIRouter(prefix="/works", tags=["works"])

UPLOAD_DIR = fileconfs.UPLOAD_DIR
MAX_FILE_SIZE_MB = fileconfs.MAX_FILE_SIZE_MB
ALLOWED_MIME_TYPES = fileconfs.ALLOWED_MIME_TYPES
THUMBNAIL_SIZE = fileconfs.THUMBNAIL_SIZE

# Define and create image and thumbnail directories
thumb_dir = os.path.join(UPLOAD_DIR, "thumbnails")
os.makedirs(thumb_dir, exist_ok=True)


@router.get("/", response_model=PaginatedResponse[WorkPublic])
def read_works(
    session: SessionDep,
    current_user: CurrentUser,
    page: int = 1,
    page_size: int = 20,
) -> Any:
    """
    Retrieve a paginated list of works.
    Returns the newest works first (ordered by uploaded_at descending).
    """
    offset = (page - 1) * page_size

    # Count the total number of works

    if current_user.is_superuser or current_user.is_approved:
        count_statement = select(func.count()).select_from(Work)
        total = session.exec(count_statement).one()
        statement = (
            select(Work)
            .options(selectinload(Work.owner))
            .order_by(Work.uploaded_at.desc())
            .offset(offset)
            .limit(page_size)
        )
        works = session.exec(statement).all()
    else:
        raise HTTPException(status_code=400, detail="Not enough permissions")

    if not works and page != 1:
        raise HTTPException(status_code=404, detail="Page not found")

    return PaginatedResponse[WorkPublic](
        total=total, page=page, page_size=page_size, items=works
    )


@router.get("/me/", response_model=PaginatedResponse[WorkPublic])
def read_works_me(
    session: SessionDep,
    current_user: CurrentUser,
    page: int = 1,
    page_size: int = 20,
) -> Any:
    """
    Retrieve a paginated list of works belonging to the current user.
    Returns the newest works first (ordered by uploaded_at descending).
    """
    offset = (page - 1) * page_size

    # Count the total number of works

    if current_user.is_superuser or current_user.is_approved:
        count_statement = select(func.count()).select_from(Work)
        count = session.exec(count_statement).one()
        statement = (
            select(Work)
            .where(Work.owner_id == current_user.id)
            .order_by(Work.uploaded_at.desc())
            .offset(offset)
            .limit(page_size)
        )
        works = session.exec(statement).all()
    else:
        raise HTTPException(status_code=400, detail="Not enough permissions")

    if not works and page != 1:
        raise HTTPException(status_code=404, detail="Page not found")

    return PaginatedResponse[WorkPublic](
        total=count, page=page, page_size=page_size, items=works
    )


@router.get("/user/{owner_id}", response_model=PaginatedResponse[WorkPublic])
def read_works_user(
    session: SessionDep,
    current_user: CurrentUser,
    owner_id: uuid.UUID,
    page: int = 1,
    page_size: int = 20,
) -> Any:
    """
    Retrieve a paginated list of works belonging to a user.
    Returns the newest works first (ordered by uploaded_at descending).
    """
    offset = (page - 1) * page_size

    # Count the total number of works

    if current_user.is_superuser or current_user.is_approved:
        count_statement = select(func.count()).select_from(Work)
        total = session.exec(count_statement).one()
        statement = (
            select(Work)
            .where(Work.owner_id == owner_id)
            .order_by(Work.uploaded_at.desc())
            .offset(offset)
            .limit(page_size)
        )
        works = session.exec(statement).all()
    else:
        raise HTTPException(status_code=400, detail="Not enough permissions")

    if not works and page != 1:
        raise HTTPException(status_code=404, detail="Page not found")

    return PaginatedResponse[WorkPublic](
        total=total, page=page, page_size=page_size, items=works
    )


@router.get("/{id}", response_model=WorkPublic)
def read_work(session: SessionDep, current_user: CurrentUser, id: uuid.UUID) -> Any:
    """
    Get work by ID.
    """
    work = session.get(Work, id)
    if not work:
        raise HTTPException(status_code=404, detail="Work not found")
    if not current_user.is_superuser and (work.owner_id != current_user.id):
        raise HTTPException(status_code=400, detail="Not enough permissions")
    return work


@router.post("/upload", response_model=WorkPublic)
async def upload_work(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    work_in: WorkCreate = Depends(),  # Uses form data
    file: UploadFile = File(...),
):
    """
    Upload new work with image and generate thumbnail.
    """

    if current_user.is_superuser or current_user.is_approved:
        # Validate MIME type
        contents = await file.read()
        mime = magic.from_buffer(contents, mime=True)

        if mime not in ALLOWED_MIME_TYPES:
            raise HTTPException(status_code=400, detail="Invalid image type.")

        # Check size
        size_mb = len(contents) / (1024 * 1024)
        if size_mb > MAX_FILE_SIZE_MB:
            raise HTTPException(status_code=400, detail="File too large.")

        # Generate filename for original image
        ext = os.path.splitext(file.filename)[-1].lower()
        filename = f"{uuid.uuid4().hex}{ext}"
        file_path = os.path.join(UPLOAD_DIR, filename)

        # Save original file
        with open(file_path, "wb") as f:
            f.write(contents)

        # Get image dimensions (width, height)
        try:
            image_pil = PILImage.open(file_path)
            width, height = image_pil.size
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid image content")

        # Optionally convert to JPEG XL (for internal use only)
        # jxl_filename = f"{uuid.uuid4().hex}.jxl"
        # jxl_path = os.path.join(UPLOAD_DIR, jxl_filename)
        # try:
        #     image_pil.save(jxl_path, "JPEGXL")
        # except Exception:
        #     pass  # Optional: log the failure, but don't crash

        # Generate thumbnail
        thumbnail_image = image_pil.copy()
        thumbnail_image.thumbnail(THUMBNAIL_SIZE)

        # Generate thumbnail filename and URL
        thumbnail_filename = f"thumb_{filename}"
        thumbnail_file_path = os.path.join(thumb_dir, thumbnail_filename)

        # Save the thumbnail
        try:
            thumbnail_image.save(thumbnail_file_path)
        except Exception as e:
            raise HTTPException(
                status_code=500, detail=f"Failed to generate thumbnail: {e}"
            )

        # Fetch tags by ID
        tags: list[Tag] = []
        if work_in.tag_ids:
            tags = session.exec(select(Tag).where(Tag.id.in_(work_in.tag_ids))).all()

        # Create Work entry
        work = Work(
            title=work_in.title,
            description=work_in.description,
            url=file_path,
            thumbnail_url=thumbnail_file_path,
            owner_id=current_user.id,
            owner_name=current_user.username,
            tags=tags,
            # Optional extras:
            # original_filename=file.filename,
            # mime_type=mime,
            # width=width,
            # height=height,
        )
        session.add(work)
        session.commit()
        session.refresh(work)
        return work
    else:
        raise HTTPException(status_code=400, detail="Not enough permissions")


@router.put("/{id}", response_model=WorkPublic)
def update_work(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    id: uuid.UUID,
    work_in: WorkUpdate,
) -> Any:
    """
    Update a work.
    """
    work = session.get(Work, id)
    if not work:
        raise HTTPException(status_code=404, detail="Work not found")
    if not current_user.is_superuser and (work.owner_id != current_user.id):
        raise HTTPException(status_code=400, detail="Not enough permissions")
    update_dict = work_in.model_dump(exclude_unset=True)
    work.sqlmodel_update(update_dict)
    session.add(work)
    session.commit()
    session.refresh(work)
    return work


@router.delete("/{id}")
def delete_work(
    session: SessionDep, current_user: CurrentUser, id: uuid.UUID
) -> Message:
    """
    Delete a work.
    """
    work = session.get(Work, id)
    if not work:
        raise HTTPException(status_code=404, detail="Work not found")
    if not current_user.is_superuser and (work.owner_id != current_user.id):
        raise HTTPException(status_code=400, detail="Not enough permissions")

    image_path = work.url
    thumb_path = work.thumbnail_url

    session.delete(work)
    session.commit()

    delete_image(image_path)
    delete_image(thumb_path)

    return Message(message="Work deleted successfully")
