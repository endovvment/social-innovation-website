import Image from "next/image";
import Link from "next/link";
import { EbookLinks } from "@/components/ebook-links";
import { NightSky } from "@/components/night-sky";
import { site } from "@/config/site";
import { kindleAsin } from "@/lib/kindle-cover";
import { pageMeta } from "@/lib/meta";
import { getEbookStores, getWorks } from "@/lib/works";

export const metadata = pageMeta("數位商城", "瀏覽電子繪本出版資訊。公開的購買連結會顯示在相關作品及商城。", "/shop");

export default function ShopPage() {
  const editions = getWorks().map((work) => {
    const stores = getEbookStores(work);
    const asin = kindleAsin(stores.map(({ url }) => url));
    if (process.env.NETLIFY === "true" && asin && work.ebookCover) {
      const params = new URLSearchParams({ asin, fallback: work.ebookCover });
      if (work.kindleCoverBaseline) params.set("baseline", work.kindleCoverBaseline);
      return { work, stores, cover: `/.netlify/functions/kindle-cover?${params}`, synced: true };
    }
    return { work, stores, cover: work.ebookCover, synced: false };
  })
    .filter(({ work, stores }) => work.status === "published" || stores.length > 0);
  const available = editions.some(({ stores }) => stores.length > 0);
  return <>
    <section className="page-mast dark-section sky-banner">
      <NightSky variant="shop" />
      <div className="site-width">
        <p className="eyebrow">數位商城</p><h1>{available ? "電子繪本" : "電子繪本即將上架"}</h1>
        <p>{available ? "選一本原創電子繪本，前往上架平台試閱或購買。" : "可先瀏覽原創作品，購買連結將於上架後公布。"}</p>
      </div>
    </section>
    <section className="site-width section-space">
      <div className="section-heading">
        <h2>原創繪本目錄</h2>
        <a className="under-link" href={site.platforms.pubu} target="_blank" rel="noopener noreferrer">逛 Pubu 作者書店</a>
      </div>
      <div className="shop-list">{editions.map(({ work, stores, cover, synced }) => <article key={work.caseNo} className="shop-row">
        <Link className="shop-work" href={`/works/${work.slug}`}>
          {cover && <Image className="shop-cover" src={cover} alt={`《${work.title}》電子書封面`} width={350} height={560} unoptimized={synced}
            sizes="(max-width: 879px) 88px, (max-width: 1319px) 10vw, 132px" />}
          <div className="shop-work-info">
            <p className="mono">CASE {work.caseNo}</p>
            <h3>{work.title}</h3>
            {work.isbn && <p className="ebook-isbn">eISBN {work.isbn}</p>}
          </div>
        </Link>
        {stores.length ? <EbookLinks caseNo={work.caseNo} stores={stores} title={work.title} />
          : <span className="edition-status">籌備中</span>}
      </article>)}</div>
    </section>
  </>;
}
