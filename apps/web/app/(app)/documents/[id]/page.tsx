"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/EmptyState";
import { FullPageSpinner } from "@/components/ui/Spinner";
import { ApiError } from "@/lib/api/client";
import { deleteDocument, getDocument } from "@/lib/services/documents.service";

export default function DocumentDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const {
    data: document,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["document", params.id],
    queryFn: () => getDocument(params.id),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteDocument(params.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["documents"] });
      router.push("/documents");
    },
  });

  if (isLoading) return <FullPageSpinner />;
  if (isError) {
    return (
      <ErrorState
        title={
          error instanceof ApiError && error.status === 404
            ? "This document isn't available"
            : undefined
        }
        message={
          error instanceof ApiError && error.status === 404
            ? "It may have been deleted."
            : error instanceof ApiError
              ? error.message
              : "Could not load document"
        }
        action={
          <Link href="/documents" className="text-sm font-medium text-indigo-600 hover:underline">
            Back to documents
          </Link>
        }
      />
    );
  }
  if (!document) return null;

  return (
    
    <div className="mx-auto w-full  flex-1 space-y-6 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link href="/documents" className="text-sm text-indigo-600 hover:underline">
            &larr; Documents
          </Link>
          <h1 className="mt-2 text-lg font-semibold text-zinc-900">
            {document.filename}
          </h1>
          <p className="text-sm text-zinc-500">
            {document.contentType}
            {document.provider &&
              document.model &&
              ` · ${document.provider}/${document.model}`}{" "}
            · {new Date(document.createdAt).toLocaleString()}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600">
              {document.status.toLowerCase()}
            </span>
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600">
              {document.totalChunks} chunks · {document.totalTokens} tokens
            </span>
            {document.pageCount != null && (
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600">
                {document.pageCount} pages
              </span>
            )}
            {document.parser && (
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600">
                {document.parser}/{document.splitter}
              </span>
            )}
            {document.category && (
              <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs text-indigo-700">
                {document.category}
              </span>
            )}
            {document.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
        <Button
          type="button"
          variant="danger"
          size="sm"
          loading={deleteMutation.isPending}
          onClick={() => {
            if (window.confirm(`Delete "${document.filename}"?`)) {
              deleteMutation.mutate();
            }
          }}
        >
          Delete
        </Button>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900">
          Chunks ({document.chunks.length})
        </h2>
        {document.chunks.map((chunk) => {
          const badgeEntries = Object.entries(chunk.metadata).filter(
            ([key, value]) =>
              key !== "source" &&
              key !== "page" &&
              key !== "section" &&
              key !== "heading" &&
              value,
          );

          return (
            <div
              key={chunk.id}
              className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-medium text-zinc-500">
                  Chunk {chunk.chunkIndex + 1}
                </p>
                {chunk.page != null && (
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600">
                    page: {chunk.page}
                  </span>
                )}
                {chunk.section && (
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600">
                    section: {chunk.section}
                  </span>
                )}
                {chunk.tokenCount != null && (
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600">
                    {chunk.tokenCount} tokens
                  </span>
                )}
                {badgeEntries.map(([key, value]) => (
                  <span
                    key={key}
                    className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600"
                  >
                    {key}: {String(value)}
                  </span>
                ))}
              </div>
              <p className="whitespace-pre-wrap text-sm text-zinc-700">
                {chunk.content}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
