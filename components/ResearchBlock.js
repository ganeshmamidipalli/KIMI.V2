import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import moment from "moment";
import arrow from "../icons/arrow.svg";
import styles from "../styles/Research.module.css";

export default function ResearchBlock({ research }) {
  const { title, description, image, slug, tags } = research.fields;
  const [isClient, setIsClient] = useState(false);

  // Ensure we're on the client side before rendering dynamic content
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Use the tags from Contentful data, filter out any undefined/null values
  const validTags = tags ? tags.filter(Boolean) : [];

  const maxDescriptionLength = 120;
  const truncatedDescription =
    description && description.length > maxDescriptionLength
      ? description.substring(0, maxDescriptionLength) + "..."
      : description || "";

  // Get the last updated date
  const lastUpdated = research.sys.updatedAt || research.sys.createdAt;

  // Format date consistently for both server and client
  const formatDate = (dateString) => {
    if (!isClient) {
      // Return a placeholder during SSR to prevent hydration mismatch
      return "Loading...";
    }
    return moment(dateString).format("DD.MM.YYYY");
  };

  return (
    <div>
      <main className={styles.mainb}>
        <div className={styles.gridx}>
          <Link href={`/research/${slug}`}>
            <div className={styles.research}>
              <div className={styles.grid2x}>
                <div className={styles.dot}></div>
                <div className={styles.researchBody}>
                  <div className={styles.padx}>
                    <div className={styles.date}>{formatDate(lastUpdated)}</div>
                    <div className={styles.researchTitle}>{title}</div>
                    <div className={styles.bodyflex}>
                      <div className={styles.desc}>{truncatedDescription}</div>
                      <div className={styles.tagcon}>
                        {validTags.length > 0 && (
                          <div className={styles.tagContainer}>
                            {validTags.map((tag, index) => (
                              <span key={index} className={styles.tag}>
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className={styles.link}>
                     Read
                      <span>
                        {" "}
                        <Image
                          src={arrow}
                          width="12"
                          height="12"
                          alt="Arrow icon"
                          className={styles.arrow}
                        />
                      </span>{" "}
                    </div>
                  </div>
                  <div className={styles.researchImage}>
                    {image && (
                      <Image
                        src={"https:" + image.fields.file.url}
                        layout="fill"
                        objectFit="cover"
                        objectPosition="top"
                        priority={true}
                        alt={title || "Research image"}
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </Link>
        </div>
      </main>
    </div>
  );
}
