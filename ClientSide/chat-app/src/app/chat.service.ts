import { Injectable } from "@angular/core";
import { io, Socket } from 'socket.io-client';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

interface JoinedData { user: string; message: string; count: string; }
interface LeftData   { user: string; message: string; }
interface MsgData    { user: string; message: string; imageUrl?: string; }
interface CountData  { count: string; }
interface TypingData { user: string; isTyping: boolean; }

@Injectable()
export class ChatService {

    private socket: Socket = io(environment.socketUrl);

    joinRoom(data: any): void {
        this.socket.emit('join', data);
    }

    leaveRoom(data: any): void {
        this.socket.emit('leave', data);
    }

    newUserJoined(): Observable<JoinedData> {
        return new Observable<JoinedData>(observer => {
            this.socket.on('new user joined', (data: JoinedData) => observer.next(data));
            return () => { this.socket.off('new user joined'); };
        });
    }

    userLeftRoom(): Observable<LeftData> {
        return new Observable<LeftData>(observer => {
            this.socket.on('left room', (data: LeftData) => observer.next(data));
            return () => { this.socket.off('left room'); };
        });
    }

    sendMessage(data: any): void {
        this.socket.emit('message', data);
    }

    newMessageReceived(): Observable<MsgData> {
        return new Observable<MsgData>(observer => {
            this.socket.on('new message', (data: MsgData) => observer.next(data));
            return () => { this.socket.off('new message'); };
        });
    }

    totalUsers(): Observable<CountData> {
        return new Observable<CountData>(observer => {
            this.socket.on('usercount', (data: CountData) => observer.next(data));
            return () => { this.socket.off('usercount'); };
        });
    }

    // Typing indicator — emit to server
    sendTyping(data: { user: string; room: string; isTyping: boolean }): void {
        this.socket.emit('typing', data);
    }

    // Typing indicator — receive from server
    userTyping(): Observable<TypingData> {
        return new Observable<TypingData>(observer => {
            this.socket.on('user typing', (data: TypingData) => observer.next(data));
            return () => { this.socket.off('user typing'); };
        });
    }
}