"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Clock,
  ExternalLink,
  Inbox,
  Mail,
  MessageSquare,
  Phone,
  Send,
  UserCheck,
} from "lucide-react";

interface EnquiryView {
  id: string;
  listingId: string;
  listingTitle: string;
  listingArea?: string;
  message: string;
  replyMessage: string | null;
  status: string;
  contactReleased: boolean;
  createdAt: string;
  repliedAt: string | null;
  counterparty: {
    name: string;
    email: string | null;
    phone: string | null;
  } | null;
}

export function EnquiriesInboxClient({
  role,
  initialEnquiries,
}: {
  role: string;
  initialEnquiries: EnquiryView[];
}) {
  const [items, setItems] = useState(initialEnquiries);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialEnquiries[0]?.id ?? null
  );
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const isSeller = role === "seller";

  const uniqueCounterparties = new Set(
    items.map((it) => it.counterparty?.name || it.listingId)
  ).size;
  const repliedCount = items.filter((it) => Boolean(it.replyMessage)).length;
  const activeEnq = items.find((it) => it.id === selectedId) ?? items[0] ?? null;

  async function updateEnquiry(
    id: string,
    payload: { replyMessage?: string; status?: "seen" | "closed"; contactReleased?: boolean }
  ) {
    const res = await fetch(`/api/enquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return;
    const data = await res.json();
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, ...data.enquiry } : it))
    );
    setReplyDrafts((prev) => ({ ...prev, [id]: "" }));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0b1714] flex items-center gap-2">
            <Inbox className="h-6 w-6 text-[#70853f]" />
            {isSeller ? "Seller Enquiry Inbox" : "Enquiries Inbox"}
          </h1>
          <p className="text-xs text-[#7a847f] mt-1">
            {isSeller
              ? "View buyer messages, reply directly, and manage contact release."
              : "Track every seller you have messaged, your sent texts, and when they replied."}
          </p>
        </div>

        {/* Inbox Summary Counters */}
        <div className="flex flex-wrap gap-2 text-xs">
          <div className="rounded-xl bg-white border border-[#d0d4ce] px-3.5 py-2">
            <span className="text-[#7a847f]">
              {isSeller ? "Buyers Messaged:" : "Sellers Texted:"}
            </span>{" "}
            <strong className="text-[#0b1714]">{uniqueCounterparties}</strong>
          </div>
          <div className="rounded-xl bg-white border border-[#d0d4ce] px-3.5 py-2">
            <span className="text-[#7a847f]">Total Chats:</span>{" "}
            <strong className="text-[#0b1714]">{items.length}</strong>
          </div>
          <div className="rounded-xl bg-[#e8f1e9] border border-[#dde7d8] px-3.5 py-2">
            <span className="text-[#70853f] font-semibold">Replied:</span>{" "}
            <strong className="text-[#0b1714]">{repliedCount}</strong>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl bg-white border border-dashed border-[#d0d4ce] p-10 text-center space-y-2">
          <MessageSquare className="h-7 w-7 text-[#70853f] mx-auto" />
          <p className="text-sm font-bold text-[#0b1714]">No enquiries yet</p>
          <p className="text-xs text-[#7a847f]">
            Open any plot in the Marketplace and send a direct message to the seller — it will appear here.
          </p>
          <Link
            href="/marketplace"
            className="inline-block mt-2 px-4 py-2 rounded-full bg-[#0b1714] text-[#d4f36a] text-xs font-bold"
          >
            Browse Marketplace
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12 items-start">
          {/* Left: Conversation Thread List */}
          <div className="lg:col-span-5 rounded-2xl bg-white border border-[#d0d4ce] divide-y divide-[#f0f2ed] overflow-hidden">
            {items.map((enq) => {
              const selected = activeEnq?.id === enq.id;
              return (
                <button
                  key={enq.id}
                  type="button"
                  onClick={() => setSelectedId(enq.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    selected ? "bg-[#e8f1e9]/70" : "hover:bg-[#f9faf7]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0b1714] truncate">
                        {enq.counterparty?.name ?? "Seller"}
                      </div>
                      <div className="text-[11px] font-medium text-[#70853f] truncate">
                        {enq.listingTitle}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        enq.replyMessage
                          ? "bg-[#0b1714] text-[#d4f36a]"
                          : "bg-[#f4f5ef] text-[#7a847f] border border-[#d0d4ce]"
                      }`}
                    >
                      {enq.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#7a847f] line-clamp-1 mt-1.5">
                    {enq.replyMessage ? `Reply: ${enq.replyMessage}` : enq.message}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#7a847f]">
                    <span>Sent {new Date(enq.createdAt).toLocaleDateString()}</span>
                    <span>
                      {enq.repliedAt
                        ? `Replied ${new Date(enq.repliedAt).toLocaleDateString()}`
                        : "Awaiting reply"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Active Chat Thread View */}
          {activeEnq ? (
            <div className="lg:col-span-7 rounded-2xl bg-white border border-[#d0d4ce] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#dde7d8]">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#70853f]">
                    <UserCheck className="h-3.5 w-3.5" />
                    {isSeller ? "Buyer" : "Seller"}: {activeEnq.counterparty?.name ?? "User"}
                  </div>
                  <h2 className="text-base font-bold text-[#0b1714] mt-0.5">
                    {activeEnq.listingTitle}
                  </h2>
                  {activeEnq.listingArea ? (
                    <div className="text-[11px] text-[#7a847f]">{activeEnq.listingArea}</div>
                  ) : null}
                </div>
                <Link
                  href={`/listings/${activeEnq.listingId}`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#f4f5ef] border border-[#d0d4ce] text-xs font-bold text-[#0b1714] hover:bg-[#e8f1e9]"
                >
                  View Plot
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>

              {/* Chat Bubbles */}
              <div className="space-y-3">
                <div className="rounded-xl bg-[#f9faf7] border border-[#dde7d8] p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-[#7a847f]">
                    <span className="font-bold text-[#0b1714]">
                      {isSeller ? activeEnq.counterparty?.name ?? "Buyer" : "You"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(activeEnq.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-[#0b1714] leading-relaxed">
                    {activeEnq.message}
                  </p>
                </div>

                {activeEnq.replyMessage ? (
                  <div className="rounded-xl bg-[#0b1714] text-white border border-[#263d35] p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[#c5d1ca]">
                      <span className="font-bold text-[#d4f36a]">
                        {isSeller ? "Your Reply" : `${activeEnq.counterparty?.name ?? "Seller"} replied`}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-[#d4f36a]" />
                        {activeEnq.repliedAt
                          ? new Date(activeEnq.repliedAt).toLocaleString()
                          : "Replied"}
                      </span>
                    </div>
                    <p className="text-xs text-[#e8f1e9] leading-relaxed">
                      {activeEnq.replyMessage}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#f4f5ef] border border-dashed border-[#d0d4ce] p-3 text-xs text-[#7a847f] flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-[#70853f]" />
                    No reply yet from {activeEnq.counterparty?.name ?? "the seller"}. Status: {activeEnq.status}.
                  </div>
                )}
              </div>

              {/* Released Contact Info */}
              {activeEnq.counterparty?.email || activeEnq.counterparty?.phone ? (
                <div className="rounded-xl bg-[#e8f1e9] border border-[#dde7d8] px-3.5 py-2.5 flex flex-wrap gap-4 text-xs text-[#0b1714] font-semibold">
                  {activeEnq.counterparty.email ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-[#70853f]" />
                      {activeEnq.counterparty.email}
                    </span>
                  ) : null}
                  {activeEnq.counterparty.phone ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-[#70853f]" />
                      {activeEnq.counterparty.phone}
                    </span>
                  ) : null}
                </div>
              ) : (
                <p className="text-[11px] text-[#7a847f]">
                  Direct phone/email stays private until released by the seller.
                </p>
              )}

              {isSeller ? (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#dde7d8]">
                  <input
                    type="text"
                    value={replyDrafts[activeEnq.id] ?? ""}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({
                        ...prev,
                        [activeEnq.id]: e.target.value,
                      }))
                    }
                    placeholder="Write a reply..."
                    className="flex-1 min-w-[200px] rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void updateEnquiry(activeEnq.id, {
                        replyMessage: replyDrafts[activeEnq.id]?.trim(),
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0b1714] text-[#d4f36a] text-xs font-bold cursor-pointer"
                  >
                    <Send className="h-3 w-3" />
                    Reply
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void updateEnquiry(activeEnq.id, {
                        contactReleased: !activeEnq.contactReleased,
                      })
                    }
                    className="px-3 py-2 rounded-lg border border-[#d0d4ce] text-xs font-semibold cursor-pointer"
                  >
                    {activeEnq.contactReleased ? "Revoke Contact" : "Release Contact"}
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
