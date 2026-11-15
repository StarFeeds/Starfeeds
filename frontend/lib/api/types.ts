export interface NotificationPrefs {
  comments: boolean;
  collab: boolean;
  mentions: boolean;
  announcements: boolean;
  weekly: boolean;
  important: boolean;
  public_profile: boolean;
  show_online: boolean;
  email_activity?: boolean;
  tips?: boolean;
  checkin?: boolean;
}

export interface User {
  id: number;
  email: string;
  username: string;
  full_name: string;
  headline: string;
  bio: string | null;
  avatar_url: string | null;
  phone?: string | null;
  is_online: boolean;
  created_at: string;
  notification_prefs?: Partial<NotificationPrefs>;
  is_admin?: boolean;
  is_active?: boolean;
}

/** Public subset of a user (author, actor, conversation partner). */
export interface PublicUser {
  id: number;
  username: string;
  full_name: string;
  headline: string;
  bio: string | null;
  avatar_url: string | null;
  is_online: boolean;
}

export interface Comment {
  id: number;
  body: string;
  created_at: string;
  /** Set on replies: the top-level comment they belong to. */
  parent_id?: number | null;
  author: PublicUser;
}

export interface Notification {
  id: number;
  type: "comment" | "upvote" | "collab" | "mention" | "system" | "checkin";
  text: string;
  read: boolean;
  created_at: string;
  idea_id: number | null;
  actor: PublicUser | null;
}

export interface CollaborationRequest {
  id: number;
  status: "pending" | "accepted" | "declined";
  created_at: string;
  idea_id: number | null;
  idea_title?: string | null;
  message?: string | null;
  from_user: PublicUser;
  to_user: PublicUser;
  conversation_id?: number | null;
}

export interface Conversation {
  id: number;
  other_user: PublicUser;
  last_message: string | null;
  last_time: string | null;
  unread: number;
}

export interface Message {
  id: number;
  body: string;
  sender_id: number;
  read: boolean;
  created_at: string;
}

export interface SearchResults {
  ideas: Idea[];
  users: PublicUser[];
}

export interface UserUpdate {
  full_name?: string;
  headline?: string;
  bio?: string | null;
  avatar_url?: string | null;
  email?: string;
  phone?: string | null;
}

export interface Idea {
  id: number;
  title: string;
  body: string;
  category: string;
  visibility: string;
  project_url: string | null;
  looking_for: string[];
  /** Owner has the team they need: no new join requests. */
  team_closed?: boolean;
  created_at: string;
  updated_at: string;
  author: User;
  upvote_count: number;
  comment_count: number;
  saved_by_me: boolean;
  upvoted_by_me: boolean;
  hidden?: boolean;
  member_count: number;
  join_status: "none" | "pending" | "member" | "owner";
}

export interface IdeaInput {
  title: string;
  body: string;
  category: string;
  visibility: "public" | "private";
  project_url?: string | null;
  looking_for?: string[];
}

export interface TeamFunnel {
  days: number;
  signups: number;
  posted: number;
  requested: number;
  activated: number;
  requests: number;
  accepted: number;
  declined: number;
  pending: number;
  pending_over_48h: number;
  median_response_hours: number | null;
  teams_active: number;
  nudged: number;
  nudged_came_back: number;
  nudged_acted: number;
  teams_by_week: { date: string; count: number }[];
  /** Sign-ups by ?ref= source: a campaign, "@username" (member invite) or "direct". */
  sources: { source: string; signups: number; activated: number; in_team: number }[];
}

export type UnsubscribeScope = "activity" | "weekly" | "announcements" | "tips";

export interface LinkCheck {
  url: string;
  embeddable: boolean;
  reachable: boolean;
}

export interface GroupMessage {
  id: number;
  body: string;
  sender_id: number;
  created_at: string;
  sender: PublicUser;
}

export interface GroupSummary {
  idea_id: number;
  title: string;
  member_count: number;
  is_owner: boolean;
  team_closed?: boolean;
}

export interface AdminStats {
  online_now: number;
  online_users: { id: number; username: string; full_name: string }[];
  active_today: number;
  active_7d: number;
  users_total: number;
  users_active: number;
  users_admin: number;
  ideas_total: number;
  ideas_hidden: number;
  comments_total: number;
  collab_pending: number;
  conversations_total: number;
  messages_total: number;
  signups_today: number;
  signups_7d: number;
  signups_30d: number;
  signups_by_day: { date: string; count: number }[];
  top_ideas: { id: number; title: string; upvotes: number }[];
}

export interface AdminUser {
  id: number;
  email: string;
  username: string;
  full_name: string;
  headline: string;
  phone: string | null;
  avatar_url: string | null;
  is_admin: boolean;
  is_active: boolean;
  is_online: boolean;
  last_seen_at?: string | null;
  created_at: string;
  signup_ip: string | null;
  signup_location: string | null;
  idea_count: number;
}

export interface AdminUserList {
  items: AdminUser[];
  total: number;
  page: number;
  page_size: number;
}

export interface AdminIdea {
  id: number;
  title: string;
  category: string;
  hidden: boolean;
  created_at: string;
  author: PublicUser;
  upvote_count: number;
  comment_count: number;
}

export interface AdminIdeaList {
  items: AdminIdea[];
  total: number;
  page: number;
  page_size: number;
}

export interface IdeaListResponse {
  items: Idea[];
  total: number;
  page: number;
  page_size: number;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

/** Enquiry from the /partners page. */
export interface PartnerInterest {
  name: string;
  organisation: string;
  role?: string;
  email: string;
  phone?: string;
  community_size?: string;
  message?: string;
}

export interface PartnerLead extends PartnerInterest {
  id: number;
  created_at: string;
}

/** What a partner's community (members who joined via its ?ref= link) did. */
export interface PartnerReport {
  ref: string;
  generated_at: string;
  members: number;
  posted: number;
  asked: number;
  in_team: number;
  teams: number;
  active_teams: number;
  weeks: { week: string; signups: number; joined_team: number }[];
  projects: {
    id: number;
    title: string;
    owner: string;
    owner_is_member: boolean;
    team_size: number;
    looking_for: string[];
    team_closed: boolean;
    created_at: string;
  }[];
  share_url: string | null;
}

/** A private weekly check-in (only its author and admins can read it). */
export interface Checkin {
  /** Monday (Lagos time) of the check-in week, YYYY-MM-DD. */
  week: string;
  shipped: string;
  blocker: string | null;
  next_step: string | null;
  updated_at: string;
}

export interface MyCheckins {
  week: string;
  current: Checkin | null;
  history: Checkin[];
  streak: number;
  total: number;
}

export interface AdminCheckin extends Checkin {
  user: PublicUser;
}

export interface CheckinSummary {
  week: string;
  weeks: { week: string; checked_in: number; members: number; blocked: number }[];
  total_checkins: number;
  builders_ever: number;
  streak_4_plus: number;
}
