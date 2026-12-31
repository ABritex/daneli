import { boolean, integer, jsonb, pgSchema, text, timestamp, uuid } from "drizzle-orm/pg-core";

// The admin owns the base tables and defines these views in scripts/portfolio-views.sql.
const portfolio = pgSchema("portfolio");

export const siteSettings = portfolio.view("site_settings", {
    key: text("key").notNull(),
    value: text("value").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
}).existing();

export const heroImages = portfolio.view("hero_images", {
    id: uuid("id").notNull(),
    imageUrl: text("image_url").notNull(),
    mobileImageUrl: text("mobile_image_url"),
    alt: text("alt").notNull(),
    sortOrder: integer("sort_order").notNull(),
    active: boolean("active").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
}).existing();

export const works = portfolio.view("works", {
    id: uuid("id").notNull(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    year: text("year").notNull(),
    client: text("client").notNull(),
    role: text("role").notNull(),
    tags: text("tags").array().notNull(),
    posterUrl: text("poster_url"),
    posterCaption: text("poster_caption").notNull(),
    videoUrl: text("video_url"),
    href: text("href"),
    liveUrl: text("live_url"),
    liveUrlTitle: text("live_url_title").notNull(),
    liveUrlCaption: text("live_url_caption").notNull(),
    gallery: text("gallery").array().notNull(),
    galleryItems: jsonb("gallery_items").$type<{ url: string; caption: string }[]>().notNull(),
    ownership: text("ownership").notNull(),
    licenseNote: text("license_note").notNull(),
    sortOrder: integer("sort_order").notNull(),
    published: boolean("published").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
}).existing();

// Published résumé entries
export const resumeExperiences = portfolio.view("resume_experiences", {
    id: uuid("id").notNull(),
    role: text("role").notNull(),
    company: text("company").notNull(),
    period: text("period").notNull(),
    description: text("description").notNull(),
    sortOrder: integer("sort_order").notNull(),
    published: boolean("published").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
}).existing();

export const resumeEducation = portfolio.view("resume_education", {
    id: uuid("id").notNull(),
    degree: text("degree").notNull(),
    school: text("school").notNull(),
    period: text("period").notNull(),
    description: text("description").notNull(),
    sortOrder: integer("sort_order").notNull(),
    published: boolean("published").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
}).existing();

export const resumeSkills = portfolio.view("resume_skills", {
    id: uuid("id").notNull(),
    category: text("category").notNull(),
    items: text("items").array().notNull(),
    sortOrder: integer("sort_order").notNull(),
    published: boolean("published").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
}).existing();

export const resumeCertificates = portfolio.view("resume_certificates", {
    id: uuid("id").notNull(),
    title: text("title").notNull(),
    issuer: text("issuer").notNull(),
    date: text("date").notNull(),
    url: text("url"),
    sortOrder: integer("sort_order").notNull(),
    published: boolean("published").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
}).existing();

export const resumeProjects = portfolio.view("resume_projects", {
    id: uuid("id").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    role: text("role").notNull(),
    link: text("link"),
    period: text("period").notNull(),
    tags: text("tags").array().notNull(),
    sortOrder: integer("sort_order").notNull(),
    published: boolean("published").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
}).existing();

export const resumeActivities = portfolio.view("resume_activities", {
    id: uuid("id").notNull(),
    title: text("title").notNull(),
    organization: text("organization").notNull(),
    period: text("period").notNull(),
    description: text("description").notNull(),
    sortOrder: integer("sort_order").notNull(),
    published: boolean("published").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
}).existing();

// Gallery sections (e.g. "Selected Frames")
export const gallerySections = portfolio.view("gallery_sections", {
    id: uuid("id").notNull(),
    name: text("name").notNull(),
    sortOrder: integer("sort_order").notNull(),
    published: boolean("published").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
}).existing();

// Published items belonging to published sections
export const galleryItems = portfolio.view("gallery_items", {
    id: uuid("id").notNull(),
    sectionId: uuid("section_id"),
    imageUrl: text("image_url").notNull(),
    title: text("title").notNull(),
    subtitle: text("subtitle").notNull(),
    awardWinning: boolean("award_winning").notNull(),
    awardTopText: text("award_top_text").notNull(),
    awardSublabel: text("award_sublabel").notNull(),
    awardLabel: text("award_label").notNull(),
    awardYear: text("award_year").notNull(),
    sortOrder: integer("sort_order").notNull(),
    published: boolean("published").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
}).existing();
