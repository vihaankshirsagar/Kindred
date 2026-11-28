export type Photo = { src: string; alt: string; by: string; page: string };

const u = (id: string, w = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`;

export const PHOTOS = {
  studying: {
    src: u("photo-1785780224428-1e71ec3a1199"),
    alt: "Two people learning together at a wooden table",
    by: "Nathan Dumlao",
    page: "https://unsplash.com/photos/JZXGFdD6UDk",
  },
  volunteers: {
    src: u("photo-1758599669406-d5179ccefcb9"),
    alt: "A group of volunteers on a riverbank after a clean-up, hugging and smiling",
    by: "Vitaly Gariev",
    page: "https://unsplash.com/photos/NGdaKKVt4w0",
  },
  bike: {
    src: u("photo-1675798227643-da319f8ee8f7", 900),
    alt: "Close-up of someone repairing a bicycle in a workshop",
    by: "Bohdan Kadun",
    page: "https://unsplash.com/photos/d284XSho6gU",
  },
  laptop: {
    src: u("photo-1758686254501-afb794642cf3", 900),
    alt: "An older man using a laptop while his wife leans in to help",
    by: "Vitaly Gariev",
    page: "https://unsplash.com/photos/Gi8-DM56n6Y",
  },
  friends: {
    src: u("photo-1768244016470-271b210a8407", 900),
    alt: "Three friends laughing and hugging outdoors",
    by: "Brian Kungu",
    page: "https://unsplash.com/photos/qXoYNo4uyiE",
  },
  groceries: {
    src: u("photo-1588964895597-cfccd6e2dbf9", 900),
    alt: "Paper grocery bags filled with fruit and bread",
    by: "Maria Lin Kim",
    page: "https://unsplash.com/photos/8RaUEd8zD-U",
  },
} satisfies Record<string, Photo>;
