import Head from "next/head";
import Image from "next/image";
import styles from "@/styles/Projects.module.css";
import Link from "next/link";
import arrow from "../icons/arrow.svg";
import Projectblock from "../components/Projectblock.js";
import moment from "moment";
import { createClient } from "contentful";

export async function getStaticProps() {
  const client = createClient({
    space: process.env.CONTENTFUL_SPACE_ID,
    accessToken: process.env.CONTENTFUL_ACCESS_TOKEN,
  });

  const res = await client.getEntries({ content_type: "project" });
  const projects = res.items;

  return {
    props: {
      projects,
    },
    revalidate: 5,
  };
}

export default function Projectindex({ projects }) {
  return (
    <>
      <Head>
        <title>Ganesh Mamidipalli</title>
        <meta
          name="description"
          content="Data Science, AI Research Portfolio and Blog"
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.png" />
        <meta charSet="UTF-8" />
        <meta httpEquiv="content-language" content="en" />
        {/* Open Graph Meta Tags */}
        <meta property="og:type" content="website" />
        <meta property="og:title" content="Ganesh Mamidipalli" />
        <meta
          property="og:image"
          content="https://res.cloudinary.com/app-department/image/upload/v1732114670/GM/ogcover.png"
        />
        <meta property="og:url" content="https://www.ganeshmamidipalli.com" />
        <meta
          property="og:description"
          content="Data Science, AI Research Portfolio and Blog"
        />

        {/* Twitter Card Meta Tags */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Ganesh Mamidipalli" />
        <meta
          name="twitter:image"
          content="https://res.cloudinary.com/app-department/image/upload/v1732114670/GM/ogcover.png"
        />
        <meta
          name="twitter:description"
          content="Data Science, AI Research Portfolio and Blog"
        />
        <meta property="og:locale" content="en_US" />
        {/* Canonical Link */}
        <link rel="canonical" href="https://www.ganeshmamidipalli.com" />
      </Head>
      <div className={`${styles.page}`}>
        <main className={styles.main}>
            <div>
              <div className={styles.projectgrid}>
                {projects.slice(0, 2).map((project) => (
                   <Projectblock key={project.sys.id} project={project} />
                ))}
              </div>
            </div>
        
        </main>
      </div>
    </>
  );
}
