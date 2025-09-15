import React from "react";
import Link from "next/link";
import Image from "next/image";
// import exlink from '../assets/exlink.svg'
import arrow from "../icons/exa.svg";
import styles from "../styles/Blog.module.css";

export default function Blogpost({ blogmedium }) {
  const { title, description, image, url, tag } = blogmedium.fields;
  const maxDescriptionLength = 120;
  const truncatedDescription =
    description.length > maxDescriptionLength
      ? description.substring(0, maxDescriptionLength) + "..."
      : description;

  return (
    <div>
      <main classNane={styles.main}>
        <a href={url}  target="_blank" rel="noopener noreferrer">
          <div className={styles.blogpost}>
            <div className={styles.blogimage}>
              <Image
                src={"https:" + image.fields.file.url}
                layout="fill"
                objectFit="cover"
                objectPosition="top"
                priority={true}
              />
            </div>
            <div className={styles.blogbody}>
              <div className={styles.blogtitle}>{title}</div>
              <div className={styles.bodyflex}>
                <div className={styles.desc}>{truncatedDescription}</div>
                <div className={`${styles.blogimage} ${styles.blogimagex}`}>
                  <Image
                    src={"https:" + image.fields.file.url}
                    layout="fill"
                    objectFit="cover"
                    objectPosition="top"
                    priority={true}
                  />
                </div>
              </div>

              <div className={styles.link}>
                Read in Medium{" "}
                <span className={styles.arrowspan}>
                  {" "}
                  <Image
                    src={arrow}
                    width="11"
                    height="11"
                    alt="G"
                    className={styles.arrow}
                  />
                </span>{" "}
              </div>
            </div>
          </div>
        </a>
      </main>
    </div>
  );
}
