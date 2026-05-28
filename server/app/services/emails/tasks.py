from arq import Retry

from services.emails.sender import send_email

async def send_email_task(
    ctx,
    to_email: str,
    subject: str,
    template_name: str,
    context: dict
): 
    try: 
        await send_email(
            to_email=to_email,
            subject=subject,
            template_name=template_name,
            context=context
        )

    except Exception as e:
        print(e)
        raise Retry(defer=10) from e