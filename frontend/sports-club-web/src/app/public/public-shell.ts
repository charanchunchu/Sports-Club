import { Component, inject, OnInit } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { SiteContent, SiteContentService } from '../services/site-content.service';

@Component({
  selector: 'app-public-shell',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './public-shell.html',
  styleUrl: './public-shell.scss'
})
export class PublicShell implements OnInit {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly contentService = inject(SiteContentService);
  content: SiteContent = {};
  menuOpen = false;

  ngOnInit(): void { this.contentService.getPublic().subscribe({ next: content => this.content = content }); }

  logout(): void {
    this.auth.logout().subscribe(() => void this.router.navigateByUrl('/'));
    this.closeMenu();
  }

  closeMenu(): void {
    this.menuOpen = false;
  }
}
