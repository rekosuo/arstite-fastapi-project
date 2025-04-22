import uuid
from datetime import UTC, datetime

from pydantic import BaseModel, EmailStr
from sqlmodel import Field, Relationship, SQLModel


# Wrapper for paginated results
class PaginatedResponse[DataT](BaseModel):
    total: int
    page: int
    page_size: int
    items: list[DataT]


# Shared properties
class UserBase(SQLModel):
    email: EmailStr = Field(unique=True, index=True, max_length=255)
    is_active: bool = True
    is_approved: bool = False
    is_superuser: bool = False
    username: str = Field(index=True, max_length=20)


# Properties to receive via API on creation
class UserCreate(UserBase):
    password: str = Field(min_length=8, max_length=40)


class UserRegister(SQLModel):
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=8, max_length=40)
    username: str | None = Field(default=None, max_length=20)


# Properties to receive via API on update, all are optional
class UserUpdate(UserBase):
    email: EmailStr | None = Field(default=None, max_length=255)  # type: ignore
    password: str | None = Field(default=None, min_length=8, max_length=40)


class UserUpdateMe(SQLModel):
    username: str | None = Field(default=None, max_length=20)
    email: EmailStr | None = Field(default=None, max_length=255)


class UpdatePassword(SQLModel):
    current_password: str = Field(min_length=8, max_length=40)
    new_password: str = Field(min_length=8, max_length=40)


# Database model, database table inferred from class name
class User(UserBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    hashed_password: str
    works: list["Work"] = Relationship(back_populates="owner", cascade_delete=True)
    created_at: datetime = Field(
        nullable=False,
        default_factory=lambda: datetime.now(tz=UTC),
        sa_column_kwargs={"onupdate": lambda: datetime.now(tz=UTC)},
    )
    updated_at: datetime = Field(
        default_factory=lambda: datetime.now(tz=UTC),
        sa_column_kwargs={"onupdate": lambda: datetime.now(tz=UTC)},
    )


# Properties to return via API, id is always required
class UserPublic(UserBase):
    id: uuid.UUID


class WorkTagLink(SQLModel, table=True):
    work_id: uuid.UUID | None = Field(
        default=None, foreign_key="work.id", primary_key=True, ondelete="CASCADE"
    )
    tag_id: uuid.UUID | None = Field(
        default=None, foreign_key="tag.id", primary_key=True, ondelete="CASCADE"
    )


# Shared properties
class WorkBase(SQLModel):
    title: str = Field(min_length=1, max_length=40)
    description: str | None = Field(default=None, max_length=255)


# Properties to receive on item update
class WorkUpdate(SQLModel):
    title: str | None = Field(default=None, min_length=1, max_length=40)  # type: ignore
    description: str | None = Field(default=None, max_length=255)
    tag_ids: list[uuid.UUID] | None = Field(default=None)


# Database model, database table inferred from class name
class Work(WorkBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    url: str
    thumbnail_url: str
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    owner: User = Relationship(back_populates="works")
    tags: list["Tag"] = Relationship(back_populates="works", link_model=WorkTagLink)
    uploaded_at: datetime = Field(
        nullable=False,
        default_factory=lambda: datetime.now(tz=UTC),
        sa_column_kwargs={"onupdate": lambda: datetime.now(tz=UTC)},
    )
    updated_at: datetime = Field(
        default_factory=lambda: datetime.now(tz=UTC),
        sa_column_kwargs={"onupdate": lambda: datetime.now(tz=UTC)},
    )


# Properties to return via API, id is always required
class WorkPublic(WorkBase):
    id: uuid.UUID
    owner_id: uuid.UUID
    owner: UserPublic
    url: str
    thumbnail_url: str
    tags: list["TagPublic"] = []


class WorkCreate(WorkBase):
    tag_ids: list[uuid.UUID] | None = []


class Tag(SQLModel, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    name: str
    works: list["Work"] = Relationship(back_populates="tags", link_model=WorkTagLink)


class TagPublic(SQLModel):
    id: uuid.UUID
    name: str


class TagsPublic(SQLModel):
    data: list[TagPublic]
    count: int


class TagCreate(SQLModel):
    name: str


class TagUpdate(SQLModel):
    name: str


# Generic message
class Message(SQLModel):
    message: str


# JSON payload containing access token
class Token(SQLModel):
    access_token: str
    token_type: str = "bearer"


# Contents of JWT token
class TokenPayload(SQLModel):
    sub: str | None = None


class NewPassword(SQLModel):
    token: str
    new_password: str = Field(min_length=8, max_length=40)
