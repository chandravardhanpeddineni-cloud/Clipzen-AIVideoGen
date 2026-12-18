export type PublishStatus = 'scheduled' | 'queued' | 'preparing' | 'publishing' | 'published' | 'failed' | 'cancelled';
export type PublishJob = {
  id: string; projectId: string; videoId: string; caption: string; username: string; accountId: string;
  scheduledAt: string | null; timezone: string | null; status: PublishStatus;
  mediaId: string | null; error: string | null; createdAt: string; updatedAt: string;
};
export type Preferences = {voiceKey: 'indian-male' | 'indian-female'; instagramEnabled: boolean};
