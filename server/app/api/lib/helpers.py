from datetime import datetime

def generate_ticket_context(
    event_img: str,
    event_title: str,
    event_description: str,
    event_date: datetime,
    event_time: datetime,
    event_location: str,
    firstname: str,
    lastname: str,
    ticket_class: str,
    purchase_date: datetime
):
    cntxt = {
        "event_image": event_img,
        "event_title": event_title,
        "event_description": event_description,
        "event_date": event_date,
        "event_time": event_time.strftime("%H:%M:%S"),
        "event_location": event_location,
        "firstname": firstname,
        "lastname": lastname,
        "ticket_class": ticket_class,
        "purchase_date": purchase_date.strftime("%d/%m/%Y"),
    }

    return cntxt


if __name__ == "__main__":
    ...