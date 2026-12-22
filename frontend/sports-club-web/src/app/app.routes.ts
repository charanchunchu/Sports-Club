import { Routes } from '@angular/router';
import { adminGuard, memberGuard } from './guards/auth.guards';

export const routes: Routes = [
	{
		path: '',
		loadComponent: () => import('./public/public-shell').then((module) => module.PublicShell),
		children: [
			{ path: '', loadComponent: () => import('./public/home/home-page').then((module) => module.HomePage) },
			{ path: 'about', loadComponent: () => import('./public/about/about-page').then((module) => module.AboutPage) },
			{ path: 'sports', loadComponent: () => import('./public/sports/sports-page').then((module) => module.SportsPage) },
			{ path: 'events', loadComponent: () => import('./public/events/events-page').then((module) => module.EventsPage) },
			{ path: 'gallery', loadComponent: () => import('./public/gallery/gallery-page').then((module) => module.GalleryPage) },
			{ path: 'contact', loadComponent: () => import('./public/contact/contact-page').then((module) => module.ContactPage) },
			{ path: 'login', loadComponent: () => import('./public/login/login-page').then((module) => module.LoginPage) },
			{ path: 'register', loadComponent: () => import('./public/register/register-page').then((module) => module.RegisterPage) },
			{ path: 'dashboard', canActivate: [memberGuard], loadComponent: () => import('./public/member-dashboard/member-dashboard-page').then((module) => module.MemberDashboardPage) },
			{ path: 'profile', canActivate: [memberGuard], loadComponent: () => import('./public/profile/profile-page').then((module) => module.ProfilePage) }
		]
	},
	{ path: 'admin', canActivate: [adminGuard], loadComponent: () => import('./admin/admin-shell').then((module) => module.AdminShell) },
	{ path: '**', redirectTo: '' }
];
