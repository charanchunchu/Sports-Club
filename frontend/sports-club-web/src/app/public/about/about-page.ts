import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteContent, SiteContentService } from '../../services/site-content.service';

@Component({
  selector: 'app-about-page',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './about-page.html',
  styleUrl: './about-page.scss'
})
export class AboutPage implements OnInit {
  private readonly contentService = inject(SiteContentService);
  content: SiteContent = {};
  ngOnInit(): void { this.contentService.getPublic().subscribe({ next: content => this.content = content }); }
}
