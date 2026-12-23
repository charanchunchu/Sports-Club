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
	{
		path: 'admin',
		canActivate: [adminGuard],
		canActivateChild: [adminGuard],
		loadComponent: () => import('./admin/admin-shell').then((module) => module.AdminShell),
		children: [
			{ path: '', pathMatch: 'full', redirectTo: 'overview' },
			{ path: 'overview', loadComponent: () => import('./admin/admin-dashboard/admin-dashboard').then((module) => module.AdminDashboard), data: { title: 'Overview', breadcrumb: 'Dashboard' } },
			{ path: 'sports', loadComponent: () => import('./admin/manage-sports/manage-sports').then((module) => module.ManageSports), data: { title: 'Sports', breadcrumb: 'Club / Sports' } },
			{ path: 'events', loadComponent: () => import('./admin/manage-events/manage-events').then((module) => module.ManageEvents), data: { title: 'Events', breadcrumb: 'Club / Events' } },
			{ path: 'members', loadComponent: () => import('./admin/manage-members/manage-members').then((module) => module.ManageMembers), data: { title: 'Members', breadcrumb: 'People / Members' } },
			{ path: 'registrations', loadComponent: () => import('./admin/manage-registrations/manage-registrations').then((module) => module.ManageRegistrations), data: { title: 'Registrations', breadcrumb: 'People / Registrations' } },
			{ path: 'gallery', loadComponent: () => import('./admin/manage-gallery/manage-gallery').then((module) => module.ManageGallery), data: { title: 'Gallery', breadcrumb: 'Website / Gallery' } },
			{ path: 'website-content', loadComponent: () => import('./admin/manage-site-content/manage-site-content').then((module) => module.ManageSiteContent), data: { title: 'Website content', breadcrumb: 'Website / Content' } },
			{ path: 'users', loadComponent: () => import('./admin/manage-user-roles/manage-user-roles').then((module) => module.ManageUserRoles), data: { title: 'User & roles', breadcrumb: 'Administration / Access' } },
			{ path: 'messages', loadComponent: () => import('./admin/manage-contact-messages/manage-contact-messages').then((module) => module.ManageContactMessages), data: { title: 'Contact messages', breadcrumb: 'Inbox' } },
			{ path: 'reports', loadComponent: () => import('./admin/reports/reports-page').then((module) => module.ReportsPage), data: { title: 'Reports', breadcrumb: 'Insights' } },
			{ path: '**', redirectTo: 'overview' }
		]
	},
	{ path: '**', redirectTo: '' }
];
