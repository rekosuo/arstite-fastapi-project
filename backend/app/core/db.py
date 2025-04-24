import os
import random
import shutil
import uuid

from PIL import Image as PILImage
from sqlmodel import Session, create_engine, select

from app import crud
from app.core.config import fileconfs, settings
from app.models import Tag, User, UserCreate, Work

engine = create_engine(str(settings.SQLALCHEMY_DATABASE_URI))


# make sure all SQLModel models are imported (app.models) before initializing DB
# otherwise, SQLModel might fail to initialize relationships properly
# for more details: https://github.com/fastapi/full-stack-fastapi-template/issues/28


def init_db(session: Session) -> None:
    # Tables should be created with Alembic migrations
    # But if you don't want to use migrations, create
    # the tables un-commenting the next lines
    # from sqlmodel import SQLModel

    # This works because the models are already imported and registered from app.models
    # SQLModel.metadata.create_all(engine)

    user = session.exec(
        select(User).where(User.email == settings.FIRST_SUPERUSER)
    ).first()
    if not user:
        user_in = UserCreate(
            email=settings.FIRST_SUPERUSER,
            password=settings.FIRST_SUPERUSER_PASSWORD,
            is_approved=True,
            is_superuser=True,
            username="superuser",
        )
        user = crud.create_user(session=session, user_create=user_in)

    user = session.exec(select(User).where(User.email == "user@example.com")).first()
    if not user:
        user_in = UserCreate(
            email="user@example.com",
            password="userexample",
            is_approved=True,
            is_superuser=False,
            username="user",
        )
        user = crud.create_user(session=session, user_create=user_in)

    user = session.exec(
        select(User).where(User.email == "unapproved@example.com")
    ).first()
    if not user:
        user_in = UserCreate(
            email="unapproved@example.com",
            password="unapproved",
            is_approved=False,
            is_superuser=False,
            username="unapproved",
        )
        user = crud.create_user(session=session, user_create=user_in)


def populate_sample_tags(session: Session) -> None:
    all_tag_names = ["Hogarth", "Chad", "Loomis", "Meme", "Dynamic"]
    for tag_name in all_tag_names:
        tag_obj = session.exec(select(Tag).where(Tag.name == tag_name)).first()
        if tag_obj:
            continue
        tag = Tag(name=tag_name)
        session.add(tag)
    session.commit()


def populate_sample_works(session: Session) -> None:
    """
    Populates the database with sample Works for testing.
    Each of the three sample users (the superuser, user@example.com, and unapproved@example.com)
    gets 10 works. The work titles follow a pattern like 'sample1', 'sample2', ... 'sample10'.

    A sample image must exist at 'uploads/sample.jpg'; that file is copied to create
    a unique image file for each work.
    """
    from os import path

    print("Current directory")
    print(os.getcwd())

    sample_image_path = "uploads/sample.png"
    if not path.exists(sample_image_path):
        print(
            f"Sample image not found at {sample_image_path}. Skipping sample works creation."
        )
        return

    # Define the sample users by email.
    sample_emails = [
        settings.FIRST_SUPERUSER,
        "user@example.com",
        "unapproved@example.com",
    ]

    sample_users: list[User] = []
    for email in sample_emails:
        user_obj = session.exec(select(User).where(User.email == email)).first()
        if user_obj:
            sample_users.append(user_obj)

    if not sample_users:
        print("No sample users found. Skipping sample works creation.")
        return

    # Define and create image and thumbnail directories
    thumb_dir = os.path.join(fileconfs.UPLOAD_DIR, "thumbnails")
    os.makedirs(thumb_dir, exist_ok=True)

    for user in sample_users:
        for i in range(1, 11):  # Generate 10 works for each user
            title = f"sample{i}_{user.username}"
            work_obj = session.exec(select(Work).where(Work.title == title)).first()
            if work_obj:
                continue
            description = f"Sample work {title} for {user.username}"
            ext = os.path.splitext(sample_image_path)[1]
            new_filename = f"{uuid.uuid4().hex}{ext}"
            new_file_path = os.path.join("uploads", new_filename)
            try:
                shutil.copy(sample_image_path, new_file_path)
            except Exception as e:
                print(f"Error copying sample image for {user.email} work {title}: {e}")
                continue
            image_pil = PILImage.open(new_file_path)
            # Generate thumbnail
            thumbnail_image = image_pil.copy()
            thumbnail_image.thumbnail(fileconfs.THUMBNAIL_SIZE)

            # Generate thumbnail filename and URL
            thumbnail_filename = f"thumb_{new_filename}"
            thumbnail_file_path = os.path.join(thumb_dir, thumbnail_filename)

            # Save the thumbnail
            try:
                thumbnail_image.save(thumbnail_file_path)
            except Exception as e:
                print(f"Error creating thumbnail for {user.email} work {title}: {e}")
                continue

            all_tag_names = ["Hogarth", "Chad", "Loomis", "Meme", "Dynamic"]
            tag_names = random.sample(all_tag_names, 3)
            tags: list[Tag] = []
            for tag_name in tag_names:
                tag_obj = session.exec(select(Tag).where(Tag.name == tag_name)).first()
                tags.append(tag_obj)

            file_url = f"uploads/{new_filename}"
            new_work = Work(
                title=title,
                description=description,
                url=file_url,
                thumbnail_url=thumbnail_file_path,
                owner_id=user.id,
                tags=tags,
            )
            session.add(new_work)

    session.commit()
