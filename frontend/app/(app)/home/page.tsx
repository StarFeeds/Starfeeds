"use client";

import { useState, useEffect } from "react";
import { FeedSkeleton } from "@/components/Skeleton";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { IdeaCard } from "@/components/IdeaCard";
import { MakePostModal } from "@/components/MakePostModal";
import { OnboardingChecklist } from "@/components/OnboardingChecklist";
import { ExploreStepper } from "@/components/ExploreStepper";
import { FeaturedIdea } from "@/components/FeaturedIdea";
import { PushPrompt } from "@/components/PushPrompt";
import { CheckinPrompt } from "@/components/CheckinPrompt";
import { api } from "@/lib/api/client";
import { Idea } from "@/lib/api/types";
import { useAuth } from "@/lib/context/auth";
import { FILTER_CATEGORIES } from "@/lib/categories";

// The default feed view is kept from the last visit and shown instantly,
// then replaced by fresh results.
const FEED_CACHE_KEY = "lm_feed";
const PAGE_SIZE = 10;

function readFeedCache(): Idea[] | null {
  try {
    const raw = localStorage.getItem(FEED_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Idea[]) : null;
  } catch {
    return null;
  }
}

function writeFeedCache(items: Idea[]) {
  try {
    const raw = JSON.stringify(items);
    // Profile photos can be inline images; don't fill the browser's storage.
    if (raw.length < 1_000_000) localStorage.setItem(FEED_CACHE_KEY, raw);
    else localStorage.removeItem(FEED_CACHE_KEY);
  } catch {}
}

export default function HomePage() {
  const { user, isLoading: authLoading } = useAuth();
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<"recent" | "top">("recent");
  const [filterCategory, setFilterCategory] = useState("All");
  const [isPublic, setIsPublic] = useState(true);
  const [composerOpen, setComposerOpen] = useState(false);
  const [myIdeaCount, setMyIdeaCount] = useState<number | null>(null);
  const [onboardingDismissed, setOnboardingDismissed] = useState(true);
  const [explored, setExplored] = useState(true);
  const [exploreOpen, setExploreOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOnboardingDismissed(localStorage.getItem("onboarding_dismissed") === "1");
      setExplored(localStorage.getItem("onboarding_explored") === "1");
    }
  }, []);

  const markExplored = () => {
    setExplored(true);
    if (typeof window !== "undefined") localStorage.setItem("onboarding_explored", "1");
  };

  // Track whether the user has posted, to drive the onboarding checklist.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        const resp = await api.ideas.list(1, 1, undefined, "recent", { authorId: user.id });
        if (!cancelled) setMyIdeaCount(resp.total);
      } catch {
        if (!cancelled) setMyIdeaCount(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const dismissOnboarding = () => {
    setOnboardingDismissed(true);
    if (typeof window !== "undefined") localStorage.setItem("onboarding_dismissed", "1");
  };

  const fetchIdeas = async () => {
    const isDefaultView = sort === "recent" && filterCategory === "All";
    const cached = isDefaultView ? readFeedCache() : null;
    if (cached) {
      setIdeas(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const cat = filterCategory === "All" ? undefined : filterCategory;
      const resp = await api.ideas.list(1, PAGE_SIZE, cat, sort);
      setIdeas(resp.items);
      setTotal(resp.total);
      setPage(1);
      if (isDefaultView) writeFeedCache(resp.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch ideas");
      setIdeas([]);
    } finally {
      setLoading(false);
    }
  };

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const cat = filterCategory === "All" ? undefined : filterCategory;
      const next = page + 1;
      const resp = await api.ideas.list(next, PAGE_SIZE, cat, sort);
      setIdeas((prev) => [...prev, ...resp.items.filter((i) => !prev.some((p) => p.id === i.id))]);
      setTotal(resp.total);
      setPage(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load more projects");
    } finally {
      setLoadingMore(false);
    }
  };

  // Starts straight away (the request carries the stored login), alongside
  // the user and Idea-of-the-day requests rather than after them.
  useEffect(() => {
    fetchIdeas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sort, filterCategory]);

  const handleUpvote = async (ideaId: number) => {
    try {
      const updated = await api.ideas.upvote(ideaId);
      setIdeas((prev) => prev.map((i) => (i.id === ideaId ? updated : i)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upvote");
    }
  };

  const handleSave = async (ideaId: number) => {
    try {
      const updated = await api.ideas.save(ideaId);
      setIdeas((prev) => prev.map((i) => (i.id === ideaId ? updated : i)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    }
  };

  if (authLoading) {
    return (
      <AppShell>
        <FeedSkeleton />
      </AppShell>
    );
  }

  const posted = (myIdeaCount ?? 0) > 0;
  const onboardingSteps = user
    ? [
        {
          key: "idea",
          label: "Post your first project",
          done: posted,
          actionLabel: "Post",
          onClick: () => setComposerOpen(true),
        },
        {
          key: "explore",
          label: "Explore 5 fresh projects",
          done: explored,
          actionLabel: "Explore",
          onClick: () => setExploreOpen(true),
        },
        {
          key: "photo",
          label: "Add a profile photo",
          done: !!user.avatar_url,
          actionLabel: "Add photo",
          href: "/profile/edit",
        },
        // Google sign-ups arrive without a number; collaborators coordinate on WhatsApp.
        ...(user.phone
          ? []
          : [
              {
                key: "phone",
                label: "Add your WhatsApp number",
                done: false,
                actionLabel: "Add",
                href: "/settings",
              },
            ]),
      ]
    : [];
  // Card stays until the two required steps (post + explore) are done. Photo is
  // a non-blocking bonus.
  const requiredDone = posted && explored;
  const showOnboarding =
    !!user && !onboardingDismissed && myIdeaCount !== null && !requiredDone;

  return (
    <AppShell>
      {showOnboarding && (
        <OnboardingChecklist steps={onboardingSteps} onDismiss={dismissOnboarding} />
      )}

      <CheckinPrompt />
      <PushPrompt />
      <FeaturedIdea />

      {/* Composer */}
      <div className="bg-white rounded-2xl border border-neutral-200 shadow-xs p-4">
        <div className="flex items-center gap-3">
          <Avatar src={user?.avatar_url} name={user?.full_name ?? user?.username} size={40} />
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="flex-1 h-11 px-4 bg-neutral-100 rounded-full text-sm text-neutral-500 text-left hover:bg-neutral-200 transition"
          >
            Share what you&apos;re working on...
          </button>
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="w-10 h-10 flex items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100 transition flex-shrink-0"
            aria-label="Create post"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>
      </div>

      {/* Filter row */}
      <div className="bg-white rounded-2xl border border-neutral-200 shadow-xs px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <span className="font-bold text-neutral-700">Filter By:</span>
        <label className="flex items-center gap-1.5 text-neutral-600">
          Category
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="bg-transparent font-semibold text-neutral-900 focus:outline-none cursor-pointer"
          >
            {FILTER_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1.5 text-neutral-600">
          Sort By
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as "recent" | "top")}
            className="bg-transparent font-semibold text-neutral-900 focus:outline-none cursor-pointer"
          >
            <option value="recent">Most Recent</option>
            <option value="top">Most Upvoted</option>
          </select>
        </label>
        <button
          type="button"
          onClick={() => setIsPublic((v) => !v)}
          className="flex items-center gap-2 text-neutral-600 ml-auto"
        >
          Visibility ({isPublic ? "Public" : "Private"})
          <span
            className={`relative w-9 h-5 rounded-full transition ${
              isPublic ? "bg-primary-600" : "bg-neutral-300"
            }`}
          >
            <span
              className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition ${
                isPublic ? "left-4" : "left-0.5"
              }`}
            />
          </span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-destructive-500/10 border border-destructive-500/20 rounded-xl">
          <p className="text-sm text-destructive-500">{error}</p>
        </div>
      )}

      {/* Feed */}
      {loading ? (
        <FeedSkeleton />
      ) : ideas.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-neutral-200">
          <p className="text-neutral-600 mb-3">No projects here yet.</p>
          <button
            onClick={() => setComposerOpen(true)}
            className="px-5 h-10 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-full transition"
          >
            Share what you&apos;re working on
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {ideas.map((idea) => (
            <IdeaCard
              key={idea.id}
              idea={idea}
              onUpvote={handleUpvote}
              onSave={handleSave}
              onDelete={(id) => {
                setIdeas((prev) => prev.filter((i) => i.id !== id));
                setTotal((t) => Math.max(0, t - 1));
              }}
            />
          ))}
          {ideas.length < total && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={loadMore}
                disabled={loadingMore}
                className="h-11 px-6 rounded-full border border-neutral-300 bg-white text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50 transition"
              >
                {loadingMore ? "Loading…" : `Show more projects (${total - ideas.length})`}
              </button>
            </div>
          )}
        </div>
      )}

      <MakePostModal
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        onCreated={() => {
          fetchIdeas();
          setMyIdeaCount((c) => (c ?? 0) + 1);
        }}
      />

      <ExploreStepper
        open={exploreOpen}
        onClose={() => setExploreOpen(false)}
        onComplete={markExplored}
        currentUserId={user?.id}
      />
    </AppShell>
  );
}
