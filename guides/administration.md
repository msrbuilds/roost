# Administration

Use the **Admin Panel** link from a privileged account. This guide shows the actual admin interface in a private local Roost installation with fictional data. The screenshots were refreshed on November 30, 2026 at 1440px wide in light and dark mode. Expand **View dark mode** to compare appearances, or select a screenshot to open the full-size capture. Admin access is deliberately unavailable in the shared public demo.

## Understand roles

Platform roles and classroom roles are separate. A platform **superadmin** controls privileged role assignments. **Admins** manage the community. **Moderators** have the content, showcase, and activation tools assigned to their role. A classroom administrator manages their classroom's learning content without automatically becoming a platform admin.

Create your initial owner using the bootstrap steps in [Getting started](./self-hosted-setup.md). Keep privileged accounts private and enable two-factor authentication from account settings.

## Check community activity

The **Dashboard** summarizes members, posts, comments, upcoming events, groups, announcements, and banned accounts. Activity and member-growth charts cover the last 30 days, including today. Contributor totals use the same rolling-period calculation as the member leaderboard.

![Admin dashboard with member and content totals, recent activity, and contributor points. (light mode)](../website/src/assets/admin/dashboard.jpg)

<details class="screenshot-variant"><summary>View dark mode: dashboard</summary>

![Admin dashboard with member and content totals, recent activity, and contributor points. (dark mode)](../website/src/assets/admin/dashboard-dark.jpg)

</details>

## Manage members and permissions

Open **Users** and search by name or username, or filter by role. The table shows role, free or premium membership, status, and join date. Use a member's action menu for the actions your role permits, including membership updates and bans. Review the member and reason before applying a ban; time-limited bans expire automatically.

![User management table showing fictional members with superadmin, admin, moderator, and user roles. (light mode)](../website/src/assets/admin/users.jpg)

<details class="screenshot-variant"><summary>View dark mode: users</summary>

![User management table showing fictional members with superadmin, admin, moderator, and user roles. (dark mode)](../website/src/assets/admin/users-dark.jpg)

</details>

Superadmin role controls govern privileged access. Grant only the role a person needs. A membership label controls access rules; it does not by itself create a Stripe subscription or payment.

## Moderate posts and comments

Use **Content** to inspect posts and comments, search the content list, and manage inappropriate or misplaced material. Check the author and surrounding conversation before changing or deleting content. Deletion can remove associated material and should be treated as permanent.

![Content moderation with sample posts, authors, categories, and management actions. (light mode)](../website/src/assets/admin/content.jpg)

<details class="screenshot-variant"><summary>View dark mode: content moderation</summary>

![Content moderation with sample posts, authors, categories, and management actions. (dark mode)](../website/src/assets/admin/content-dark.jpg)

</details>

## Organize categories and announcements

**Categories** lets you add, edit, and order post topics. Use descriptive names that help members find the right conversation.

![Category management with Introductions, Questions, Share your work, and Learning resources. (light mode)](../website/src/assets/admin/categories.jpg)

<details class="screenshot-variant"><summary>View dark mode: categories</summary>

![Category management with Introductions, Questions, Share your work, and Learning resources. (dark mode)](../website/src/assets/admin/categories-dark.jpg)

</details>

**Announcements** manages notices for the whole site or a selected group. Create a notice, choose its scope and active state, and review the message before publishing. The sample below is inactive.

![An inactive welcome announcement in the administration list. (light mode)](../website/src/assets/admin/announcements.jpg)

<details class="screenshot-variant"><summary>View dark mode: announcements</summary>

![An inactive welcome announcement in the administration list. (dark mode)](../website/src/assets/admin/announcements-dark.jpg)

</details>

## Review project submissions

In **Showcases**, review pending projects before approval. Inspect the submission and its destination, then approve or reject it. Approved, featured, rejected, and all-submission filters help you return to previous decisions.

![Showcase moderation queue with one fictional Learning journal project awaiting review. (light mode)](../website/src/assets/admin/showcases.jpg)

<details class="screenshot-variant"><summary>View dark mode: showcase moderation</summary>

![Showcase moderation queue with one fictional Learning journal project awaiting review. (dark mode)](../website/src/assets/admin/showcases-dark.jpg)

</details>

## Customize branding and feature access

**Site Settings** controls the community name, tagline, description, theme logos, favicon, brand color, and support details. Use **Save Changes** to apply your edits. Storage must be configured for image uploads.

![Site settings showing the community identity and logo upload controls. (light mode)](../website/src/assets/admin/settings.jpg)

<details class="screenshot-variant"><summary>View dark mode: settings</summary>

![Site settings showing the community identity and logo upload controls. (dark mode)](../website/src/assets/admin/settings-dark.jpg)

</details>

Under **Feature Modules**, choose **Everyone**, **Premium Only**, or **Disabled** for Live Room, Activations, Roadmap & Issues, and Showcase. Access settings affect navigation and feature availability; configure the corresponding service before making a feature available.

![Feature module access controls in site settings. (light mode)](../website/src/assets/admin/features.jpg)

<details class="screenshot-variant"><summary>View dark mode: feature modules</summary>

![Feature module access controls in site settings. (dark mode)](../website/src/assets/admin/features-dark.jpg)

</details>

## Manage optional live sessions and activations

**Live Room** manages a broadcast's title, description, video source, and schedule. Verify the video and access settings before going live. The illustrated workshop is scheduled and idle, with no broadcast running.

![Live Room administration with an idle scheduled community workshop. (light mode)](../website/src/assets/admin/live-room.jpg)

<details class="screenshot-variant"><summary>View dark mode: live sessions</summary>

![Live Room administration with an idle scheduled community workshop. (dark mode)](../website/src/assets/admin/live-room-dark.jpg)

</details>

**Activations** manages product definitions and member activation requests. Review a request and provide only the access information appropriate for that member. The illustrated request uses example.com and contains no real license keys or credentials.

![Activation administration with a fictional pending product request. (light mode)](../website/src/assets/admin/activations.jpg)

<details class="screenshot-variant"><summary>View dark mode: activations</summary>

![Activation administration with a fictional pending product request. (dark mode)](../website/src/assets/admin/activations-dark.jpg)

</details>

**Subscriptions** is relevant only when paid memberships and Stripe are configured. The sample local install and shared public demo keep paid checkout disabled.

## Create and verify backups

Open **Backups**, choose **Create Backup Now**, and wait for a successful result. The history lists stored backup files and offers authorized downloads. This screenshot shows a real backup of the fictional local database.

![Database backup management with a successful local backup and stored backup history. (light mode)](../website/src/assets/admin/backups.jpg)

<details class="screenshot-variant"><summary>View dark mode: backups</summary>

![Database backup management with a successful local backup and stored backup history. (dark mode)](../website/src/assets/admin/backups-dark.jpg)

</details>

A backup beside the application is useful for testing, but it does not protect against losing the host. Configure a private offsite destination, an automated backup schedule, and restore tests before relying on it for production. Automatic deployment backups require the documented deployment hook; they are not guaranteed by every hosting method. Database dumps do not replace a separate backup of uploaded files.

Follow [Backups & recovery](./backups.md) for destination configuration, command-line operation, retention, and restore verification.
