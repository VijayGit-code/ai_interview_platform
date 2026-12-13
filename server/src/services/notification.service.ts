import { INotification, Notification } from '../models/Notification';
import { emitToUser } from '../sockets';

export async function notify(
  userId: string,
  type: INotification['type'],
  title: string,
  message: string,
  link?: string,
) {
  const n = await Notification.create({ userId, type, title, message, link });
  emitToUser(userId, 'notification:new', n.toObject());
  return n;
}
