from prisma import Prisma
from api.db.url import prisma_database_url

_db_url = prisma_database_url()
db = Prisma(datasource={"url": _db_url}) if _db_url else Prisma()


async def connect():
    await db.connect()


async def disconnect():
    await db.disconnect()
