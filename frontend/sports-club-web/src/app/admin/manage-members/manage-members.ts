
import {
  Component,
  EventEmitter,
  Output,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { API_BASE_URL } from '../../services/api.config';

interface Member {
  id: number;
  name: string;
  email: string;
  mobile: string;
  sportId: number;
  sport: string;
  joinDate: string;
  status: 'Active' | 'Inactive';
}

interface Sport {
  id: number;
  name: string;
}

@Component({
  selector: 'app-manage-members',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './manage-members.html',
  styleUrl: './manage-members.scss'
})
export class ManageMembers implements OnInit {

  @Output() backToDashboard = new EventEmitter<void>();

  private membersApiUrl = `${API_BASE_URL}/members`;
  private sportsApiUrl = `${API_BASE_URL}/sports`;

  members: Member[] = [];
  sports: Sport[] = [];

  searchText = '';
  selectedSport = 'All';
  selectedMember: Member | null = null;

  isLoading = false;
  errorMessage = '';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.loadSports();
    this.loadMembers();
  }

  loadSports() {
    this.http.get<Sport[]>(this.sportsApiUrl).subscribe({
      next: (data) => {
        this.sports = data;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading sports:', error);
      }
    });
  }

  loadMembers() {
    this.isLoading = true;
    this.errorMessage = '';

    this.http.get<Member[]>(this.membersApiUrl).subscribe({
      next: (data) => {
        this.members = data;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading members:', error);
        this.errorMessage = 'Unable to load members. Please check the backend.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  get filteredMembers(): Member[] {
    const search = this.searchText.trim().toLowerCase();

    return this.members.filter(member => {
      const matchesSearch =
        member.name.toLowerCase().includes(search) ||
        member.email.toLowerCase().includes(search) ||
        member.mobile.includes(search);

      const matchesSport =
        this.selectedSport === 'All' ||
        member.sport === this.selectedSport;

      return matchesSearch && matchesSport;
    });
  }

  get activeMembers(): number {
    return this.members.filter(
      member => member.status === 'Active'
    ).length;
  }

  get inactiveMembers(): number {
    return this.members.filter(
      member => member.status === 'Inactive'
    ).length;
  }

  viewMember(member: Member) {
    this.selectedMember = member;
  }

  closeDetails() {
    this.selectedMember = null;
  }

  toggleStatus(member: Member) {
    const updatedMember = {
      name: member.name,
      email: member.email,
      mobile: member.mobile,
      sportId: member.sportId,
      status: member.status === 'Active' ? 'Inactive' : 'Active'
    };

    this.http.put(`${this.membersApiUrl}/${member.id}`, updatedMember)
      .subscribe({
        next: () => {
          this.loadMembers();
          if (this.selectedMember?.id === member.id) {
            this.selectedMember = null;
          }
        },
        error: (error) => {
          console.error('Error updating member status:', error);
          this.errorMessage = 'Unable to update member status.';
          this.cdr.detectChanges();
        }
      });
  }

  deleteMember(id: number) {
    const confirmed = confirm(
      'Are you sure you want to delete this member?'
    );

    if (confirmed) {
      this.http.delete(`${this.membersApiUrl}/${id}`).subscribe({
        next: () => {
          if (this.selectedMember?.id === id) {
            this.selectedMember = null;
          }
          this.loadMembers();
        },
        error: (error) => {
          console.error('Error deleting member:', error);
          this.errorMessage = 'Unable to delete member.';
          this.cdr.detectChanges();
        }
      });
    }
  }
}
