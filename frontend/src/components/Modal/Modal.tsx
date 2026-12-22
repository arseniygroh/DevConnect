import { ReactNode } from "react";


type Props = {
    isOpen: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
};

export default function Modal({isOpen, title, onClose, children}: Props) {
    return children;
}