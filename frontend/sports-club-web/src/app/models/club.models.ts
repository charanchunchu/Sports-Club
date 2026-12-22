export interface Sport {
  id: number;
  name: string;
  icon: string;
  description: string;
  isActive: boolean;
  createdAtUtc?: string;
}

export interface ClubEvent {
  id: number;
  title: string;
  sportId: number;
  sport: string;
  date: string;
  time: string;
  location: string;
  description: string;
  status: 'Upcoming' | 'Completed' | string;
  createdAtUtc?: string;
}

export interface GalleryItem {
  id: number;
  title: string;
  category: string;
  imageUrl: string;
  createdAtUtc: string;
}

export interface Member {
  id: number;
  name: string;
  email: string;
  mobile: string;
  sportId: number;
  sport: string;
  joinDate: string;
  status: 'Active' | 'Inactive' | string;
}

export interface Registration {
  id: number;
  memberId: number;
  name: string;
  email: string;
  mobile: string;
  sport: string;
  type: 'Membership' | 'Event' | string;
  eventId: number | null;
  eventName: string | null;
  registeredAtUtc: string;
}

export interface CreateMemberRequest {
  name: string;
  email: string;
  mobile: string;
  sportId: number;
  status: 'Active';
}

export interface CreateMemberResponse {
  id: number;
  message: string;
}

export interface CreateRegistrationRequest {
  memberId: number;
  eventId: number | null;
  type: 'Membership' | 'Event';
}

export interface CreateRegistrationResponse {
  id: number;
  message: string;
}
