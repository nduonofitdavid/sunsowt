from arq.connections import RedisSettings

from services.emails.tasks import send_email_task

class WorkerSettings:
    functions = [
        send_email_task 
    ]

    redis_settings = RedisSettings(
        host="localhost",
        port=6379
    )

    queue_name = "high_priority"

    max_jobs = 10