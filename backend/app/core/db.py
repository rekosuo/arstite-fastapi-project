from sqlmodel import Session, create_engine, select

from app import crud
from app.core.config import settings
from app.models import Tag, User, UserCreate, Work, WorkCreate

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

    user = session.exec(
        select(User).where(User.email == "user@example.com")
    ).first()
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


#        UPLOAD_DIR = "uploads"
#        user = session.exec(
#            select(User).where(User.email == settings.FIRST_SUPERUSER)
#        ).first()
#        work = session.exec(select(Work).where(Work.title == "testwork-1")).first()
#
#        print("Creating works")
#        if not work:
#            for i in range(0, 30):
#                print(f"Creating work {i}")
#                work_in = WorkCreate(
#                    title=f"testwork-{i}",
#                    description=f"desc-testwork-{i}",
#                    url=f"/{UPLOAD_DIR}/{i}",
#                )
#                work = Work.model_validate(work_in, update={"owner_id": user.id})
#                session.add(work)
#                session.commit()
#                session.refresh(work)
#                return work