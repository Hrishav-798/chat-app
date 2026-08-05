import {
  Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewChecked, HostListener
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ChatService } from '../chat.service';
import { AuthService } from '../auth.service';
import { ToastService } from '../toast.service';

export interface ChatMessage {
  user: string;
  message: string;
  timestamp: Date;
  isSystem?: boolean;   // join/leave messages
  isOwn?: boolean;
  showAvatar?: boolean; // first in consecutive group
  dateSeparator?: string; // non-null = show a date divider before this message
  imageUrl?: string;
}

@Component({
  standalone: false,
  selector: 'app-chat',
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css'],
  providers: [ChatService]
})
export class ChatComponent implements OnInit, OnDestroy, AfterViewChecked {
  @ViewChild('messageContainer') private messageContainer!: ElementRef<HTMLDivElement>;
  @ViewChild('messageInput') private messageInput!: ElementRef<HTMLTextAreaElement>;

  roomsForChat: string[] = ['Angular', 'React', 'Vue', 'General'];
  messages: ChatMessage[] = [];
  typingUsers: string[] = [];

  joined = false;
  joinedRoom = '';
  selectedRoom = '';
  chatForm!: FormGroup;
  currentUser: { name: string; email: string; _id: string } | null = null;

  isDarkMode = false;
  isMobileChatOpen = false;   // mobile: true = show chat pane
  searchQuery = '';
  isProfileOpen = false;
  profileForm!: FormGroup;
  isSavingProfile = false;

  showEmojiPicker = false;
  selectedImage: File | null = null;
  imagePreviewUrl: string | ArrayBuffer | null = null;
  isUploading = false;

  private typingTimer: any;
  private shouldScrollBottom = false;

  constructor(
    private _chatService: ChatService,
    private auth: AuthService,
    private toast: ToastService,
    private router: Router,
    private fb: FormBuilder
  ) {}

  ngOnInit() {
    this.currentUser = this.auth.getCurrentUser();
    if (!this.currentUser) {
      this.router.navigateByUrl('/login');
      return;
    }

    // Restore dark mode
    const savedTheme = localStorage.getItem('chatapp_theme');
    this.isDarkMode = savedTheme === 'dark';
    this.applyTheme();

    this.chatForm = this.fb.group({
      messageText: ['']
    });

    this.profileForm = this.fb.group({
      name: [this.currentUser.name, Validators.required],
      about: ['Hey there! I am using ChatApp']
    });

    // Fetch full profile in background
    this.auth.getProfile().subscribe({
      next: (user) => {
        this.profileForm.patchValue({
          name: user.name,
          about: user.about || 'Hey there! I am using ChatApp'
        });
        if (this.currentUser) {
          this.currentUser.name = user.name;
        }
      },
      error: (err) => console.error('Error fetching profile', err)
    });

    // Socket.IO subscriptions
    this._chatService.newUserJoined().subscribe(data => {
      this.addSystemMessage(`${data.user} ${data.message}`);
    });

    this._chatService.userLeftRoom().subscribe(data => {
      this.addSystemMessage(`${data.user} ${data.message}`);
    });

    this._chatService.newMessageReceived().subscribe(data => {
      this.addMessage(data.user, data.message, undefined, data.imageUrl);
    });

    this._chatService.totalUsers().subscribe(data => {
      // User count can be displayed in the header
    });

    this._chatService.userTyping().subscribe(data => {
      if (data.isTyping) {
        if (!this.typingUsers.includes(data.user)) {
          this.typingUsers = [...this.typingUsers, data.user];
        }
      } else {
        this.typingUsers = this.typingUsers.filter(u => u !== data.user);
      }
    });

    this.toast.show('Connected to chat server', 'success');
  }

  ngOnDestroy() {
    if (this.joined) {
      this.leaveRoom();
    }
  }

  ngAfterViewChecked() {
    if (this.shouldScrollBottom) {
      this.scrollToBottom();
      this.shouldScrollBottom = false;
    }
  }

  // ---- Room management ----

  selectRoom(room: string) {
    if (room === this.joinedRoom) return;

    if (this.joined) {
      this.leaveRoom();
    }

    this.selectedRoom = room;
    this.messages = [];
    this.joinRoom();

    // Mobile: open chat pane
    this.isMobileChatOpen = true;
  }

  joinRoom() {
    if (!this.selectedRoom || !this.currentUser) return;
    this.joined = true;
    this.joinedRoom = this.selectedRoom;
    this._chatService.joinRoom({ user: this.currentUser.name, room: this.selectedRoom });
  }

  leaveRoom() {
    if (!this.currentUser || !this.joinedRoom) return;
    this._chatService.leaveRoom({ user: this.currentUser.name, room: this.joinedRoom });
    this.joined = false;
    this.joinedRoom = '';
  }

  backToList() {
    this.isMobileChatOpen = false;
  }

  // ---- Messaging ----

  sendMessage() {
    const text = this.chatForm.get('messageText')!.value?.trim();
    if ((!text && !this.selectedImage) || !this.joined || !this.currentUser) return;

    if (this.selectedImage) {
      this.isUploading = true;
      this.auth.uploadImage(this.selectedImage).subscribe({
        next: (res) => {
          this.isUploading = false;
          this.emitMessageAndOptimistic(text, res.imageUrl);
          this.removeImage();
        },
        error: (err) => {
          this.isUploading = false;
          this.toast.show(err.error?.message || 'Failed to upload image', 'error');
        }
      });
    } else {
      this.emitMessageAndOptimistic(text);
    }
  }

  private emitMessageAndOptimistic(text: string, imageUrl?: string) {
    if (!this.currentUser) return;
    this._chatService.sendMessage({
      user: this.currentUser.name,
      room: this.joinedRoom,
      message: text,
      imageUrl
    });

    // Optimistic: add own message immediately
    this.addMessage(this.currentUser.name, text, true, imageUrl);
    this.chatForm.get('messageText')!.setValue('');
    this.resetTextarea();

    // Stop typing indicator
    this.emitTyping(false);
  }

  onKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  onInputChange() {
    this.autoGrowTextarea();
    this.emitTyping(true);
    clearTimeout(this.typingTimer);
    this.typingTimer = setTimeout(() => this.emitTyping(false), 2000);
  }

  // ---- Image Upload & Emoji ----

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file && file.type.startsWith('image/')) {
      if (file.size > 5 * 1024 * 1024) {
        this.toast.show('Image exceeds 5MB limit', 'error');
        return;
      }
      this.selectedImage = file;
      const reader = new FileReader();
      reader.onload = e => this.imagePreviewUrl = reader.result;
      reader.readAsDataURL(file);
    } else if (file) {
      this.toast.show('Please select a valid image file', 'error');
    }
    // reset input so the same file can be selected again if removed
    event.target.value = null;
  }

  removeImage() {
    this.selectedImage = null;
    this.imagePreviewUrl = null;
  }

  toggleEmojiPicker() {
    this.showEmojiPicker = !this.showEmojiPicker;
  }

  addEmoji(event: any) {
    const emojiStr = event.emoji?.native || event.emoji?.colons || event.native;
    if (!emojiStr) return;

    const inputNode = this.messageInput.nativeElement;
    const currentText = this.chatForm.get('messageText')!.value || '';
    const cursorPosition = inputNode.selectionStart || currentText.length;

    const textBefore = currentText.substring(0, cursorPosition);
    const textAfter = currentText.substring(inputNode.selectionEnd || cursorPosition);
    
    const newText = textBefore + emojiStr + textAfter;
    this.chatForm.get('messageText')!.setValue(newText);
    
    // Set cursor position back after emoji
    setTimeout(() => {
      inputNode.focus();
      const newCursorPos = cursorPosition + emojiStr.length;
      inputNode.setSelectionRange(newCursorPos, newCursorPos);
      this.autoGrowTextarea();
    }, 0);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    const target = event.target as HTMLElement;
    // Close emoji picker if clicked outside emoji container and emoji button
    if (this.showEmojiPicker && !target.closest('.emoji-picker-container') && !target.closest('#emojiBtn')) {
      this.showEmojiPicker = false;
    }
  }

  private emitTyping(isTyping: boolean) {
    if (!this.currentUser || !this.joined) return;
    this._chatService.sendTyping({
      user: this.currentUser.name,
      room: this.joinedRoom,
      isTyping
    });
  }

  // ---- Message helpers ----

  private addMessage(user: string, text: string, isOwn?: boolean, imageUrl?: string) {
    const now = new Date();
    const ownMsg = isOwn !== undefined ? isOwn : (user === this.currentUser?.name);

    const dateSep = this.getDateSeparator(now);

    const prev = this.messages.filter(m => !m.isSystem).slice(-1)[0];
    const showAvatar = !prev || prev.user !== user || prev.isSystem === true;

    this.messages.push({
      user,
      message: text,
      timestamp: now,
      isOwn: ownMsg,
      showAvatar,
      dateSeparator: dateSep,
      imageUrl
    });

    this.shouldScrollBottom = true;
  }

  private addSystemMessage(text: string) {
    this.messages.push({
      user: 'system',
      message: text,
      timestamp: new Date(),
      isSystem: true
    });
    this.shouldScrollBottom = true;
  }

  private getDateSeparator(d: Date): string | undefined {
    const msgs = this.messages.filter(m => m.dateSeparator !== undefined);
    if (msgs.length === 0) {
      return this.formatDate(d);
    }
    const lastMsgDate = msgs[msgs.length - 1].timestamp;
    if (lastMsgDate && this.formatDate(d) !== this.formatDate(lastMsgDate)) {
      return this.formatDate(d);
    }
    return undefined;
  }

  formatDate(d: Date): string {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  formatTime(d: Date): string {
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  }

  getInitials(name: string): string {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

  get typingText(): string {
    if (this.typingUsers.length === 0) return '';
    if (this.typingUsers.length === 1) return `${this.typingUsers[0]} is typing…`;
    return `${this.typingUsers.slice(0, 2).join(', ')} are typing…`;
  }

  get filteredRooms(): string[] {
    if (!this.searchQuery) return this.roomsForChat;
    return this.roomsForChat.filter(r => r.toLowerCase().includes(this.searchQuery.toLowerCase()));
  }

  // ---- UI helpers ----

  private scrollToBottom() {
    try {
      const el = this.messageContainer.nativeElement;
      el.scrollTop = el.scrollHeight;
    } catch {}
  }

  autoGrowTextarea() {
    if (!this.messageInput) return;
    const el = this.messageInput.nativeElement;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 120) + 'px';
  }

  resetTextarea() {
    if (!this.messageInput) return;
    this.messageInput.nativeElement.style.height = 'auto';
  }

  toggleDarkMode() {
    this.isDarkMode = !this.isDarkMode;
    localStorage.setItem('chatapp_theme', this.isDarkMode ? 'dark' : 'light');
    this.applyTheme();
  }

  private applyTheme() {
    if (this.isDarkMode) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  }

  // ---- Profile Management ----

  openProfile() {
    this.isProfileOpen = true;
  }

  closeProfile() {
    this.isProfileOpen = false;
  }

  saveProfile() {
    if (this.profileForm.invalid) return;
    this.isSavingProfile = true;
    const { name, about } = this.profileForm.value;
    
    this.auth.updateProfile(name, about).subscribe({
      next: (res) => {
        this.isSavingProfile = false;
        this.toast.show('Profile updated successfully', 'success');
        if (this.currentUser) {
           this.currentUser.name = name;
        }
      },
      error: (err) => {
        this.isSavingProfile = false;
        this.toast.show(err.error?.message || 'Failed to update profile', 'error');
      }
    });
  }

  logout() {
    this.leaveRoom();
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }

  // Avatar color based on username
  avatarColor(name: string): string {
    const colors = ['#3390EC','#E05899','#7B61FF','#2AB57D','#F5A623','#E8483A','#5B5EA6'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  }
}