import uuid, datetime as dt
from sqlalchemy import Column, String, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from .db import Base

def _uuid(): return str(uuid.uuid4())

class Contact(Base):
    __tablename__ = "contact"
    id = Column(String, primary_key=True, default=_uuid)
    full_name = Column(String)
    phone_e164 = Column(String, unique=True, index=True)
    email = Column(String)
    created_at = Column(DateTime, default=dt.datetime.utcnow)

class Conversation(Base):
    __tablename__ = "conversation"
    id = Column(String, primary_key=True, default=_uuid)
    contact_id = Column(String, ForeignKey("contact.id"), index=True)
    channel = Column(String, default="whatsapp")
    last_msg_at = Column(DateTime, default=dt.datetime.utcnow)
    contact = relationship("Contact")

class Message(Base):
    __tablename__ = "message"
    id = Column(String, primary_key=True, default=_uuid)
    conversation_id = Column(String, ForeignKey("conversation.id"), index=True)
    direction = Column(String)  # 'in' | 'out'
    body = Column(Text)
    provider_sid = Column(String)  # opcional (si luego sincronizas)
    status = Column(String)        # opcional
    created_at = Column(DateTime, default=dt.datetime.utcnow)
