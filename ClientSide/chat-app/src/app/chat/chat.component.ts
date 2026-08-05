import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ChatService } from '../chat.service';

@Component({
  standalone: false,
  selector: 'app-chat',
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css'],
  providers: [ChatService]
})
export class ChatComponent implements OnInit {
  onlineUser: any = [];
  u: string = '';
  roomsForChat: string[] = ['Angular', 'React', 'Vue'];
  joined: boolean = false;
  messageArray: Array<{ user: string; message: string }> = [];
  join_message: string = '';
  leave_message: string = '';
  count: any;
  userJoined: string = '';
  roomJoined: string = '';
  chatForm!: FormGroup;
  userInfo: any;

  constructor(private _chatService: ChatService, private fb: FormBuilder) {
    this._chatService.newUserJoined()
      .subscribe(data => this.messageArray.push(data));

    this._chatService.userLeftRoom()
      .subscribe(data => this.messageArray.push(data));

    this._chatService.newMessageReceived()
      .subscribe(data => this.messageArray.push(data));

    this._chatService.totalUsers()
      .subscribe((data) => {
        this.count = data.count;
      });
  }

  join() {
    this.joined = true;
    this.leave_message = '';
    this.join_message = 'You have joined the room ' + this.roomJoined;
    this._chatService.joinRoom({ user: this.chatForm.get('user')!.value, room: this.chatForm.get('room')!.value });
  }

  leave() {
    this.joined = false;
    this.join_message = '';
    this.leave_message = 'You have left the room ' + this.roomJoined;
    this._chatService.leaveRoom({ user: this.chatForm.get('user')!.value, room: this.chatForm.get('room')!.value });
  }

  sendMessage() {
    this._chatService.sendMessage({
      user: this.chatForm.get('user')!.value,
      room: this.chatForm.get('room')!.value,
      message: this.chatForm.get('messageText')!.value
    });
  }

  ngOnInit() {
    this.userInfo = history.state;
    this.u = this.userInfo.email;
    this.chatForm = this.fb.group({
      user: ['', Validators.required],
      room: ['', Validators.required],
      messageText: ['']
    });
  }

  changeRoom(e: any) {
    this.room.setValue(e.target.value, { onlySelf: true });
  }

  get room() {
    return this.chatForm.get('room')!;
  }

  getOnlineUsers() {
    // placeholder for future implementation
  }
}