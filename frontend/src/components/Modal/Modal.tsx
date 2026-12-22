"use client";
import { MouseEvent, ReactNode, useEffect, useRef } from "react";

type Props = {
    isOpen: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
};

export default function Modal({isOpen, title, onClose, children}: Props) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (isOpen && !dialog.open) {
            dialog.showModal();
        } else if (!isOpen && dialog.open) {
            dialog.close();
        }
    }, [isOpen]);

    function handleBackdropClick(e: MouseEvent<HTMLDialogElement>) {
        if (e.target === dialogRef.current) {
            onClose();
        }
    }

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="modal-title"
            onClose={onClose}
            onClick={handleBackdropClick}
        >
            <header>
                <h3 id="modal-title">{title}</h3>
                <button type="button" onClick={onClose} aria-label="Close modal">
                    x
                </button>
            </header>
            <div>{children}</div>
        </dialog>
    );
}