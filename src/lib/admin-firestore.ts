import { 
  collection, 
  getDocs, 
  query, 
  orderBy, 
  where,
  doc,
  deleteDoc,
  updateDoc,
  getDoc,
  limit,
  Timestamp,
  writeBatch
} from 'firebase/firestore';
import { db } from './firebase';

export interface Message {
  id?: string;
  originalText: string;
  encryptedText: string;
  submissionId: string;
  timestamp: Timestamp;
  claimed: boolean;
  claimedBy?: string;
  claimedAt?: Timestamp;
}

export interface UserTurns {
  id?: string;
  userId: string;
  date: string;
  turnsUsed: number;
  maxTurns: number;
}

export interface AdminStats {
  totalMessages: number;
  claimedMessages: number;
  unclaimedMessages: number;
  totalUsers: number;
  messagesSubmittedToday: number;
  messagesClaimedToday: number;
}

// Get all messages with pagination
export async function getAllMessages(limitCount: number = 50): Promise<Message[]> {
  const q = query(
    collection(db, 'messages'),
    orderBy('timestamp', 'desc'),
    limit(limitCount)
  );
  
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  } as Message));
}

// Get all user turns
export async function getAllUserTurns(): Promise<UserTurns[]> {
  const q = query(
    collection(db, 'userTurns'),
    orderBy('date', 'desc')
  );
  
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  } as UserTurns));
}

// Delete a message
export async function deleteMessage(messageId: string): Promise<void> {
  await deleteDoc(doc(db, 'messages', messageId));
}

// Delete all user turns (reset daily limits)
export async function resetAllUserTurns(): Promise<void> {
  const querySnapshot = await getDocs(collection(db, 'userTurns'));
  const batch = writeBatch(db);
  
  querySnapshot.docs.forEach((doc) => {
    batch.delete(doc.ref);
  });
  
  await batch.commit();
}

// Get admin statistics
export async function getAdminStats(): Promise<AdminStats> {
  const today = new Date().toISOString().split('T')[0];
  const todayStart = new Date(today);
  const todayEnd = new Date(today);
  todayEnd.setDate(todayEnd.getDate() + 1);
  
  // Get all messages
  const messagesQuery = query(collection(db, 'messages'));
  const messagesSnapshot = await getDocs(messagesQuery);
  const messages = messagesSnapshot.docs.map(doc => doc.data() as Message);
  
  // Get all user turns
  const userTurnsQuery = query(collection(db, 'userTurns'));
  const userTurnsSnapshot = await getDocs(userTurnsQuery);
  const userTurns = userTurnsSnapshot.docs.map(doc => doc.data() as UserTurns);
  
  // Calculate stats
  const totalMessages = messages.length;
  const claimedMessages = messages.filter(m => m.claimed).length;
  const unclaimedMessages = totalMessages - claimedMessages;
  
  const uniqueUsers = new Set([
    ...messages.filter(m => m.claimedBy).map(m => m.claimedBy),
    ...userTurns.map(u => u.userId)
  ]).size;
  
  const messagesSubmittedToday = messages.filter(m => {
    const messageDate = m.timestamp.toDate();
    return messageDate >= todayStart && messageDate < todayEnd;
  }).length;
  
  const messagesClaimedToday = messages.filter(m => {
    if (!m.claimedAt) return false;
    const claimDate = m.claimedAt.toDate();
    return claimDate >= todayStart && claimDate < todayEnd;
  }).length;
  
  return {
    totalMessages,
    claimedMessages,
    unclaimedMessages,
    totalUsers: uniqueUsers,
    messagesSubmittedToday,
    messagesClaimedToday
  };
}

// Get messages by date range
export async function getMessagesByDateRange(startDate: Date, endDate: Date): Promise<Message[]> {
  const q = query(
    collection(db, 'messages'),
    where('timestamp', '>=', Timestamp.fromDate(startDate)),
    where('timestamp', '<=', Timestamp.fromDate(endDate)),
    orderBy('timestamp', 'desc')
  );
  
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  } as Message));
}

// Caesar cipher decryption for admin viewing
export function caesarDecrypt(text: string, shift: number = 7): string {
  return text.replace(/[a-zA-Z]/g, function(char) {
    const start = char <= 'Z' ? 65 : 97;
    const code = char.charCodeAt(0);
    let shifted = ((code - start - shift + 26) % 26) + start;
    return String.fromCharCode(shifted);
  });
}

// Export data as CSV
export function exportToCSV(data: any[], filename: string): void {
  if (data.length === 0) return;
  
  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        if (value instanceof Date) {
          return value.toISOString();
        }
        if (typeof value === 'string' && value.includes(',')) {
          return `"${value}"`;
        }
        return value || '';
      }).join(',')
    )
  ].join('\n');
  
  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}-${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
