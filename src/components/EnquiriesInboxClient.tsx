"use client";

import { useState } from "react";
import { Inbox, Mail, Phone } from "lucide-react";

interface EnquiryView {
  id: string;
  listingId: string;
  listingTitle: string;
  message: string;
  replyMessage: string | null;
  status: string;
  contactReleased: boolean;
  createdAt: string;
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
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const isSeller = role === "seller";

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
      <div>
        <h1 className="text-2xl font-bold text-[#0b1714] flex items-center gap-2">
          <Inbox className="h-6 w-6 text-[#70853f]" />
          {isSeller ? "Seller Enquiry Inbox" : "My Direct Enquiries"}
        </h1>
        <p className="text-xs text-[#7a847f] mt-1">
          In-platform threads with status tracking (`sent`, `seen`, `replied`, `closed`)
          and consented contact release (`ENQ-01`–`ENQ-04`).
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl bg-white border border-dashed border-[#d0d4ce] p-8 text-center text-xs text-[#7a847f]">
          No enquiries yet.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((enq) => (
            <div
              key={enq.id}
              className="rounded-2xl bg-white border border-[#d0d4ce] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-[#0b1714]">
                    {enq.listingTitle}
                  </div>
                  <div className="text-[11px] text-[#7a847f]">
                    {isSeller ? "Buyer" : "Seller"}: {enq.counterparty?.name ?? "User"} ·{" "}
                    {new Date(enq.createdAt).toLocaleString()}
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#0b1714] text-[#d4f36a] text-[10px] font-bold uppercase">
                  {enq.status}
                </span>
              </div>

              <p className="text-xs bg-[#f9faf7] border border-[#dde7d8] rounded-xl p-3 text-[#0b1714]">
                {enq.message}
              </p>

              {enq.replyMessage ? (
                <p className="text-xs bg-[#e8f1e9] rounded-xl p-3 text-[#0b1714]">
                  <strong>Reply:</strong> {enq.replyMessage}
                </p>
              ) : null}

              {enq.counterparty?.email || enq.counterparty?.phone ? (
                <div className="flex flex-wrap gap-3 text-xs text-[#0b1714] font-semibold">
                  {enq.counterparty.email ? (
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5 text-[#70853f]" />
                      {enq.counterparty.email}
                    </span>
                  ) : null}
                  {enq.counterparty.phone ? (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5 text-[#70853f]" />
                      {enq.counterparty.phone}
                    </span>
                  ) : null}
                </div>
              ) : (
                <p className="text-[11px] text-[#7a847f]">
                  Direct phone/email hidden until released by seller per privacy policy.
                </p>
              )}

              {isSeller ? (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={replyDrafts[enq.id] ?? ""}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [enq.id]: e.target.value }))
                    }
                    placeholder="Write a reply..."
                    className="flex-1 min-w-[200px] rounded-lg border border-[#d0d4ce] px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void updateEnquiry(enq.id, {
                        replyMessage: replyDrafts[enq.id]?.trim(),
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#0b1714] text-[#d4f36a] text-xs font-bold cursor-pointer"
                  >
                    Reply
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void updateEnquiry(enq.id, {
                        contactReleased: !enq.contactReleased,
                      })
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#d0d4ce] text-xs font-semibold cursor-pointer"
                  >
                    {enq.contactReleased ? "Revoke Contact" : "Release Contact"}
                  </button>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
