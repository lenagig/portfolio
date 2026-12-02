"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Project } from "../data/projects";
import { CloseIcon, NextIcon, PlayerPlayIcon, PreviousIcon } from "./icons";

type ProjectPreviewDialogProps = {
  project: Project | null;
  onClose: () => void;
  onNavigate: (direction: -1 | 1) => void;
  canNavigate: boolean;
};

type ProjectCopyLayerProps = {
  project: Project;
  className: string;
  isOutgoing?: boolean;
};

function ProjectEyebrowCopy({ project, className, isOutgoing = false }: ProjectCopyLayerProps) {
  return (
    <p className={className} aria-hidden={isOutgoing ? "true" : undefined}>
      {project.number} <span aria-hidden="true">/</span> {project.name}
    </p>
  );
}

function ProjectTrackInfo({ project, className, isOutgoing = false }: ProjectCopyLayerProps) {
  return (
    <div className={className} aria-hidden={isOutgoing ? "true" : undefined}>
      <p className="project-dialog__track-title project-dialog__selectable" aria-live={isOutgoing ? undefined : "polite"} aria-atomic="true">
        {project.name}
      </p>
      <p className="project-dialog__player-summary project-dialog__selectable">{project.summary}</p>
    </div>
  );
}

function ProjectStoryContent({ project, className, isOutgoing = false }: ProjectCopyLayerProps) {
  return (
    <div className={className} aria-hidden={isOutgoing ? "true" : undefined} inert={isOutgoing || undefined}>
      <h3 className="project-dialog__mobile-story-title">作品紹介</h3>
      <p className="project-dialog__summary project-dialog__selectable">{project.summary}</p>
      <p className="project-dialog__description project-dialog__selectable">{project.description}</p>
      <div className="project-dialog__divider" />

      <dl className="project-dialog__details">
        <div>
          <dt>使用技術</dt>
          <dd className="project-dialog__selectable">{project.stack}</dd>
        </div>
        <div>
          <dt>役割</dt>
          <dd className="project-dialog__selectable">{project.role}</dd>
        </div>
      </dl>

      <a className="project-dialog__cta" href={project.protopediaUrl} target="_blank" rel="noopener noreferrer">
        <span>詳細を見る</span>
        <span aria-hidden="true">↗</span>
      </a>
      <p className="project-dialog__mobile-sound">SOUND OFF · PAUSED</p>
    </div>
  );
}

export function ProjectPreviewDialog({ project, onClose, onNavigate, canNavigate }: ProjectPreviewDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const storyRef = useRef<HTMLElement>(null);
  const copyTransitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const backdropPointerRef = useRef<{ id: number; startedOutside: boolean; endedOutside: boolean } | null>(null);
  const [navigationDirection, setNavigationDirection] = useState<-1 | 1 | null>(null);
  const [previousProject, setPreviousProject] = useState<Project | null>(null);
  const [copyTransitionPhase, setCopyTransitionPhase] = useState<"out" | "in" | null>(null);
  const outgoingCopyClass = previousProject && copyTransitionPhase === "out"
    ? " project-dialog__copy--outgoing"
    : "";
  const incomingCopyClass = copyTransitionPhase === "out"
    ? " project-dialog__copy--waiting"
    : copyTransitionPhase === "in"
      ? " project-dialog__copy--incoming"
      : "";
  const coverChangeClass = navigationDirection === null
    ? ""
    : navigationDirection === 1
      ? " project-dialog__cover-enter--next"
      : " project-dialog__cover-enter--previous";

  useEffect(() => {
    if (project && dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
    if (project && storyRef.current) {
      storyRef.current.scrollTop = 0;
    }
  }, [project]);

  useEffect(() => () => {
    if (copyTransitionTimerRef.current !== null) clearTimeout(copyTransitionTimerRef.current);
  }, []);

  function closeDialog() {
    dialogRef.current?.close();
  }

  function isOutsideDialog(clientX: number, clientY: number) {
    const rect = dialogRef.current?.getBoundingClientRect();
    return !!rect && (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom);
  }

  function navigate(direction: -1 | 1) {
    if (!project) return;

    setPreviousProject(project);
    setNavigationDirection(direction);
    setCopyTransitionPhase("out");
    if (copyTransitionTimerRef.current !== null) clearTimeout(copyTransitionTimerRef.current);
    copyTransitionTimerRef.current = setTimeout(() => {
      setPreviousProject(null);
      setCopyTransitionPhase("in");
      copyTransitionTimerRef.current = setTimeout(() => {
        setCopyTransitionPhase(null);
        copyTransitionTimerRef.current = null;
      }, 250);
    }, 130);
    onNavigate(direction);
  }

  return (
    <dialog
      className="project-dialog"
      ref={dialogRef}
      onPointerDown={(event) => {
        backdropPointerRef.current = {
          id: event.pointerId,
          startedOutside: event.target === event.currentTarget && isOutsideDialog(event.clientX, event.clientY),
          endedOutside: false,
        };
        if (!(event.target instanceof Element) || !event.target.closest(".project-dialog__selectable")) {
          event.currentTarget.ownerDocument.getSelection()?.removeAllRanges();
        }
      }}
      onPointerUp={(event) => {
        const gesture = backdropPointerRef.current;
        if (gesture?.id === event.pointerId) {
          gesture.endedOutside = event.target === event.currentTarget && isOutsideDialog(event.clientX, event.clientY);
        }
      }}
      onPointerCancel={() => {
        backdropPointerRef.current = null;
      }}
      onClick={(event) => {
        const gesture = backdropPointerRef.current;
        backdropPointerRef.current = null;
        if (event.target === dialogRef.current && gesture?.startedOutside && gesture.endedOutside) closeDialog();
      }}
      onCancel={(event) => event.preventDefault()}
      onClose={() => {
        backdropPointerRef.current = null;
        if (copyTransitionTimerRef.current !== null) clearTimeout(copyTransitionTimerRef.current);
        copyTransitionTimerRef.current = null;
        setPreviousProject(null);
        setCopyTransitionPhase(null);
        setNavigationDirection(null);
        onClose();
      }}
      onKeyDown={(event) => {
        if (!event.currentTarget.open || !canNavigate || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]")) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          navigate(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
      aria-label={project ? `${project.name} のプレビュー` : undefined}
    >
      {project && (
        <>
          <div className="project-dialog__mobile-bar">
            <button className="project-dialog__mobile-close" onClick={closeDialog} type="button" aria-label="閉じる">
              <CloseIcon />
            </button>
            <p>作品プレビュー</p>
            <span aria-hidden="true" />
          </div>

          <section className="project-dialog__player" aria-label={`${project.name} のプレビュー画面`}>
            <div className="project-dialog__player-eyebrow-stack">
              {previousProject && (
                <ProjectEyebrowCopy
                  key={`${previousProject.id}-outgoing-eyebrow`}
                  project={previousProject}
                  className={`project-dialog__player-eyebrow${outgoingCopyClass}`}
                  isOutgoing
                />
              )}
              <ProjectEyebrowCopy
                key={`${project.id}-incoming-eyebrow`}
                project={project}
                className={`project-dialog__player-eyebrow${incomingCopyClass}`}
              />
            </div>

            <div
              key={project.id}
              className={`project-dialog__cover-slot${coverChangeClass}`}
              style={{ backgroundColor: project.cover.backgroundColor }}
            >
              {project.cover.backgroundImage && (
                <Image
                  className="project-dialog__cover-background"
                  src={project.cover.backgroundImage}
                  alt=""
                  fill
                  sizes="(max-width: 820px) 354px, 356px"
                />
              )}
              <Image
                className="project-dialog__cover-image"
                src={project.cover.src}
                alt={project.cover.alt}
                fill
                sizes="(max-width: 820px) 354px, 356px"
              />
            </div>

            <div className="project-dialog__track-info-stack">
              {previousProject && (
                <ProjectTrackInfo
                  key={`${previousProject.id}-outgoing-track-info`}
                  project={previousProject}
                  className={`project-dialog__track-info${outgoingCopyClass}`}
                  isOutgoing
                />
              )}
              <ProjectTrackInfo
                key={`${project.id}-incoming-track-info`}
                project={project}
                className={`project-dialog__track-info${incomingCopyClass}`}
              />
            </div>

            <div className="project-dialog__progress" aria-hidden="true">
              <span />
            </div>
            <div className="project-dialog__times" aria-hidden="true">
              <span>00:00</span>
              <span>--:--</span>
            </div>

            <div className="project-dialog__controls" role="group" aria-label="作品切り替えとプレビュー再生">
              <button
                className="project-dialog__control project-dialog__control--secondary"
                type="button"
                onClick={() => navigate(-1)}
                disabled={!canNavigate}
                aria-label="前の作品"
              >
                <PreviousIcon />
              </button>
              <button className="project-dialog__control project-dialog__control--play" type="button" disabled aria-label="再生（音源準備中）">
                <PlayerPlayIcon />
              </button>
              <button
                className="project-dialog__control project-dialog__control--secondary"
                type="button"
                onClick={() => navigate(1)}
                disabled={!canNavigate}
                aria-label="次の作品"
              >
                <NextIcon />
              </button>
            </div>
          </section>

          <section className="project-dialog__story" ref={storyRef} aria-label="作品概要">
            <div className="project-dialog__story-heading">
              <h2 className="project-dialog__eyebrow">
                <span className="project-dialog__desktop-label">作品概要</span>
                <span className="project-dialog__mobile-label">ABOUT THIS PROJECT</span>
              </h2>
              <button className="project-dialog__close" onClick={closeDialog} type="button" aria-label="閉じる">
                <CloseIcon />
              </button>
            </div>

            <div className="project-dialog__story-content-stack">
              {previousProject && (
                <ProjectStoryContent
                  key={`${previousProject.id}-outgoing-story`}
                  project={previousProject}
                  className={`project-dialog__story-content${outgoingCopyClass}`}
                  isOutgoing
                />
              )}
              <ProjectStoryContent
                key={`${project.id}-incoming-story`}
                project={project}
                className={`project-dialog__story-content${incomingCopyClass}`}
              />
            </div>
          </section>
        </>
      )}
    </dialog>
  );
}
