import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import styles from "../styles/FilterableContentList.module.css";

export default function FilterableContentList({ blogmediums = [], projects = [], research = [] }) {
  const [activeFilter, setActiveFilter] = useState("all");

  // Debug logging
  console.log("BlogMediums:", blogmediums.length);
  console.log("Projects:", projects.length);
  console.log("Research:", research.length);

  // Combine all content with type information
  const allContent = [
    ...blogmediums.slice(0,5).map(item => ({
      ...item,
      type: "Notes",
      title: item.fields.title,
      url: `${item.fields.url}`,
      image: item.fields.image,
      className: styles.noteItem,
      updatedAt: item.sys.updatedAt || item.sys.createdAt,
      openInNewTab: true
    })),
    ...projects.slice(0, 5).map(item => ({
      ...item,
      type: "Project",
      slug: item.fields.slug,
      title: item.fields.title,
      url: `/projects/${item.fields.slug}`,
      image: item.fields.image,
      className: styles.projectItem,
      updatedAt: item.sys.updatedAt || item.sys.createdAt,
      openInNewTab: false
    })),
    ...research.slice(0, 5).map(item => ({
      ...item,
      type: "Research",
      slug: item.fields.slug,
      title: item.fields.title,
      url: `/research/${item.fields.slug}`,
      image: item.fields.image,
      className: styles.researchItem,
      updatedAt: item.sys.updatedAt || item.sys.createdAt,
      openInNewTab: false
    }))
  ].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)); // Sort by date, latest first

  console.log("All content:", allContent);

  // Filter content based on active filter
  const filteredContent = activeFilter === "all" 
    ? allContent 
    : allContent.filter(item => {
        if (activeFilter === "notes") return item.type === "Notes";
        if (activeFilter === "projects") return item.type === "Project";
        if (activeFilter === "research") return item.type === "Research";
        return false;
      });

  const filterTypes = [
    { key: "all", label: "All" },
    { key: "notes", label: "Notes" },
    { key: "projects", label: "Projects" },
    { key: "research", label: "Research" }
  ];

  return (
    <section className={styles.section}>
      <div className={styles.container}>
        {/* Filter Header */}
        <div className={styles.filterHeader}>
          <div className={styles.filterTabs}>
            {filterTypes.map(filter => (
              <button
                key={filter.key}
                className={`${styles.filterTab} ${
                  activeFilter === filter.key ? styles.active : ""
                }`}
                onClick={() => setActiveFilter(filter.key)}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content List */}
        <div className={styles.contentList}>
          {filteredContent.map((item, index) => {
            const linkContent = (
              <div className={`${styles.contentItem}`}>
                <div className={styles.imageContainer}>
                  {item.image && (
                    <Image
                      src={`https:${item.image.fields.file.url}`}
                      alt={item.title || "Content image"}
                      width={40}
                      height={40}
                      className={styles.contentImage}
                    />
                  )}
                </div>
                <div className={styles.contentInfo}>
                  <div className={styles.contentType}>{item.type}</div>
                  <div className={styles.contentTitle}>{item.title}</div>
                </div>
              </div>
            );

            // For Notes (external URLs), open in new tab
            if (item.openInNewTab) {
              return (
                <a 
                  key={`${item.type}-${item.url}-${index}`}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.externalLink}
                >
                  {linkContent}
                </a>
              );
            }

            // For internal links (Projects, Research)
            return (
              <Link key={`${item.type}-${item.slug}-${index}`} href={item.url}>
                {linkContent}
              </Link>
            );
          })}
        </div>

        {/* Empty State */}
        {filteredContent.length === 0 && (
          <div className={styles.emptyState}>
            <p>No {activeFilter === "all" ? "content" : activeFilter} found.</p>
          </div>
        )}
      </div>
    </section>
  );
}