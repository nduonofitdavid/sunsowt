from arq import create_pool
from arq.connections import RedisSettings

redis_settings = RedisSettings(
    host="localhost",
    port=6379
)

async def get_redis_pool():
    return await create_pool(redis_settings)