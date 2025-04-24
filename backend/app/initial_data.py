import logging

from sqlmodel import Session

from app.core.db import engine, init_db, populate_sample_tags, populate_sample_works

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def init() -> None:
    with Session(engine) as session:
        init_db(session)
        populate_sample_tags(session)
        populate_sample_works(session)


def main() -> None:
    logger.info("Creating initial data")
    init()
    logger.info("Initial data created")


if __name__ == "__main__":
    main()
