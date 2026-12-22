import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/catalog";

const representativePhotos: Record<
  Product["series"],
  {
    src: string;
    shownModel: string;
    title: string;
    creator: string;
    sourceUrl: string;
    license: string;
    licenseUrl: string;
  }
> = {
  L: {
    src: "/printer-photos/l-series-et2550.jpg",
    shownModel: "EcoTank ET-2550",
    title: "Epson ET-2550 printer",
    creator: "Santeri Viinamäki",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Epson_ET-2550_printer.jpg",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
  },
  SX: {
    src: "/printer-photos/sx-series-ep803a.jpg",
    shownModel: "Colorio EP-803A",
    title: "Epson EP-803A 2",
    creator: "Mr.ちゅらさん",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Epson_EP-803A_2.jpg",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
  },
  TX: {
    src: "/printer-photos/tx-series-s22.jpg",
    shownModel: "Stylus S22",
    title: "Epson Stylus S22-3859",
    creator: "Raimond Spekking",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Epson_Stylus_S22-3859.jpg",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
  },
  PX: {
    src: "/printer-photos/px-series-r2000.jpg",
    shownModel: "Stylus Photo R2000",
    title: "Epson Stylus Photo R2000 Impresora 2014-03",
    creator: "Pezgata",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Epson_Stylus_Photo_R2000_Impresora_2014-03.jpg",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
  },
};

export function PrinterPhoto({
  model,
  series,
  href,
  variant = "card",
}: {
  model: string;
  series: Product["series"];
  href?: string;
  variant?: "card" | "detail" | "hero";
}) {
  const photo = representativePhotos[series];
  const image = (
    <>
      <Image
        className="printer-photo-image"
        src={photo.src}
        alt={`Representative Epson ${series} Series photo. The pictured model is Epson ${photo.shownModel}, not Epson ${model}.`}
        fill
        sizes="(max-width: 700px) 90vw, 360px"
        unoptimized
      />
      <span className="image-note">Representative: Epson {photo.shownModel} (not Epson {model})</span>
    </>
  );

  const visual = href ? (
    <Link
      className="printer-visual"
      href={href}
      aria-label={`View Epson ${model} details; representative photo shows Epson ${photo.shownModel}`}
    >
      {image}
    </Link>
  ) : variant === "hero" ? (
    <div className="hero-photo-visual">{image}</div>
  ) : (
    <div className="purchase-visual">{image}</div>
  );

  return (
    <figure className={`printer-photo printer-photo-${variant}`}>
      {visual}
      <figcaption className="image-credit">
        Photo: <a href={photo.sourceUrl} target="_blank" rel="noreferrer">“{photo.title}” by {photo.creator}</a>;
        resized by Wikimedia Commons. Licensed under{" "}
        <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a>.
      </figcaption>
    </figure>
  );
}
