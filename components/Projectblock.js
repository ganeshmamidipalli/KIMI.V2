import React from "react";
import Link from "next/link";
import Image from "next/image";
import arrow from "../icons/arrow.svg";
import styles from "../styles/Projects.module.css";

export default function Projectblock({ project }) {
  const { title, description, image, slug, tags } = project.fields;

  // Use the tags from Contentful data, filter out any undefined/null values
  const validTags = tags ? tags.filter(Boolean) : [];

  const maxDescriptionLength = 120;
  const truncatedDescription =
    description && description.length > maxDescriptionLength
      ? description.substring(0, maxDescriptionLength) + "..."
      : description || "";

  return (
    <div>
      <main className={styles.mainb}>
        <div className={styles.gridx}>
          <Link href={`/projects/${slug}`}>
            <div className={styles.projectcon}>
              <div className={styles.project}>
                <div className={styles.imgcon}>
                 <div className={styles.proimage}>
                  {image && (
                    <Image
                      src={"https:" + image.fields.file.url}
                      layout="fill"
                      objectFit="cover"
                      objectPosition="top"
                      priority={true}
                      alt={title || "Project image"}
                    />
                  )}
                </div> 
                </div>
                
                <div className={styles.probody}>
                  <div className={styles.padx}>
                
                    <div className={styles.protitle}>{title}</div>
                    <div className={styles.bodyflex}>
                      <div className={styles.desc}>{truncatedDescription}</div>
                    </div>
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
                    View Project
                    <span>
                      {" "}
                      <Image
                        src={arrow}
                        width="14"
                        height="14"
                        alt="Arrow icon"
                        className={styles.arrow}
                      />
                    </span>{" "}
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
