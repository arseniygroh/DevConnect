"use client";
import { MouseEvent, ReactNode, useEffect, useRef } from "react";
import styles from "./Modal.module.css";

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
            className={styles.dialog}
            ref={dialogRef}
            aria-labelledby="modal-title"
            onClose={onClose}
            onClick={handleBackdropClick}
        >
            <header className={styles.header}>
                <h3 id="modal-title">{title}</h3>
                <button className={styles.close} type="button" onClick={onClose} aria-label="Close modal">
                    x
                </button>
            </header>
            <div className={styles.body}>{children}</div>
        </dialog>
    );
}