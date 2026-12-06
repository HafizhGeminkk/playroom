"use client";
import Link from "next/link";
import { useT } from "@/lib/i18n";
export default function NotFound() { const { t } = useT(); return <div className="card mx-auto max-w-md p-6 text-center"><h1 className="text-4xl">{t("notFound.title")}</h1><p className="mt-2 font-semibold">{t("notFound.description")}</p><Link href="/" className="btn btn-primary mt-4">{t("notFound.back")}</Link></div>; }
