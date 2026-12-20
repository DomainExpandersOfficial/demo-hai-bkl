export interface ConversationBookingRef {
  id: string;
  subject: string;
  status: string;
}

export interface ConversationCounterpart {
  id: string;
  name: string;
  initials: string;
  role: string;
  avatarUrl: string;
}

export interface ConversationRecord {
  id: string;
  client_id: string;
  creator_id: string;
  booking_id: string | null;
  created_at: string;
  updated_at: string;
  last_message_at: string;
  booking?: ConversationBookingRef | null;
  counterpart?: ConversationCounterpart;
  lastMessage?: string;
  unreadCount: number;
}

export interface MessageRecord {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
  /** Derived on the server for the current viewer; never trusted from the client. */
  mine?: boolean;
}
