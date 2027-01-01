export type UserRole = "student" | "admin";
export type ProfileVisibility = "public" | "private";
export type ProjectVisibility = "public" | "unlisted" | "private";
export type InvitationStatus = "pending" | "accepted" | "declined";
export type ReviewType = "technical" | "community";
export type ReportStatus = "pending" | "reviewing" | "resolved" | "dismissed";

export interface Profile {
  id: string;
  username: string;
  full_name: string;
  headline: string | null;
  bio: string | null;
  avatar_url: string | null;
  education: string | null;
  institution: string | null;
  specialization: string | null;
  academic_year: string | null;
  graduation_year: number | null;
  location: string | null;
  skills: string[];
  interests: string[];
  github_url: string | null;
  linkedin_url: string | null;
  website_url: string | null;
  instagram_url?: string | null;
  twitter_url?: string | null;
  youtube_url?: string | null;
  contact_email?: string | null;
  whatsapp_number?: string | null;
  visibility: ProfileVisibility;
  role: UserRole;
  is_suspended: boolean;
  onboarding_completed: boolean;
  terms_accepted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Technology {
  id: string;
  name: string;
  slug: string;
  category: string | null;
  created_at: string;
}

export interface EducationProgram {
  id: string;
  name: string;
  is_active: boolean;
  created_at: string;
}

export interface ProjectMedia {
  id: string;
  project_id: string;
  media_url: string;
  media_type: "image" | "video";
  alt_text: string | null;
  display_order: number;
  created_at: string;
}

export interface ProjectContributor {
  id: string;
  project_id: string;
  user_id: string | null;
  invited_email?: string | null;
  role: string;
  contribution_description: string | null;
  invitation_status: InvitationStatus;
  invited_by: string | null;
  invited_at: string;
  accepted_at: string | null;
  invitation_token?: string | null;
  expires_at?: string | null;
  email_delivery_status?: "sent" | "failed" | "not_configured" | "skipped" | null;
  email_sent_at?: string | null;
  profile?: Pick<Profile, "id" | "username" | "full_name" | "avatar_url" | "headline" | "institution"> | null;
  project?: Pick<Project, "id" | "slug" | "title" | "tagline" | "cover_image_url" | "status" | "project_type"> | null;
}

export interface Project {
  id: string;
  owner_id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  problem_statement: string | null;
  solution: string | null;
  target_audience: string | null;
  how_it_works: string | null;
  features: string | null;
  achievements: string | null;
  academic_context: string | null;
  category_id: string | null;
  project_type: string;
  status: string;
  visibility: ProjectVisibility;
  is_draft: boolean;
  is_featured: boolean;
  is_archived: boolean;
  cover_image_url: string | null;
  github_url: string | null;
  demo_url: string | null;
  documentation_url: string | null;
  video_url: string | null;
  paper_url: string | null;
  likes_count: number;
  bookmarks_count: number;
  views_count: number;
  comments_count: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined relations
  owner?:
    | (Pick<
        Profile,
        | "id"
        | "username"
        | "full_name"
        | "avatar_url"
        | "headline"
        | "institution"
        | "education"
      > &
        Partial<
          Pick<
            Profile,
            | "bio"
            | "github_url"
            | "linkedin_url"
            | "website_url"
            | "instagram_url"
            | "twitter_url"
            | "youtube_url"
            | "contact_email"
            | "whatsapp_number"
          >
        >)
    | null;
  category?: Pick<Category, "id" | "name" | "slug"> | null;
  technologies?: Technology[];
  media?: ProjectMedia[];
  contributors?: ProjectContributor[];
  user_has_liked?: boolean;
  user_has_bookmarked?: boolean;
}

export interface ReviewRating {
  id: string;
  review_id: string;
  criterion: string;
  rating: number;
}

export interface Review {
  id: string;
  project_id: string;
  reviewer_id: string;
  review_type: ReviewType;
  overall_rating: number;
  feedback: string;
  created_at: string;
  updated_at: string;
  reviewer?: Pick<Profile, "id" | "username" | "full_name" | "avatar_url" | "headline" | "institution"> | null;
  ratings?: ReviewRating[];
}

export interface CommentItem {
  id: string;
  project_id: string;
  user_id: string;
  parent_id: string | null;
  content: string;
  created_at: string;
  updated_at: string;
  author?: Pick<Profile, "id" | "username" | "full_name" | "avatar_url" | "headline"> | null;
  replies?: CommentItem[];
}

export interface NotificationItem {
  id: string;
  recipient_id: string;
  actor_id: string | null;
  notification_type: string;
  entity_type: string | null;
  entity_id: string | null;
  message: string | null;
  action_url: string | null;
  is_read: boolean;
  created_at: string;
  actor?: Pick<Profile, "id" | "username" | "full_name" | "avatar_url"> | null;
}

export interface ReportItem {
  id: string;
  reporter_id: string;
  target_type: "project" | "profile" | "review" | "comment";
  target_id: string;
  reason: string;
  description: string | null;
  status: ReportStatus;
  moderator_id: string | null;
  resolution_note: string | null;
  created_at: string;
  resolved_at: string | null;
  reporter?: Pick<Profile, "id" | "username" | "full_name"> | null;
}

export interface AuditLogItem {
  id: string;
  admin_id: string;
  action: string;
  target_type: string;
  target_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
  admin?: Pick<Profile, "id" | "username" | "full_name"> | null;
}

export interface ProfileStats {
  projectsCount: number;
  contributionsCount: number;
  followersCount: number;
  followingCount: number;
  totalViews: number;
  totalLikes: number;
  totalBookmarks: number;
}
