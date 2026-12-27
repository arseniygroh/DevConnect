type Props = {
    hasNext: boolean;
    hasPrevious: boolean;
    handleNext: () => void;
    handlePrev: () => void;
    totalPages: number;
    page: number;
}

export default function Pagination({handleNext, handlePrev, hasNext, hasPrevious, page, totalPages}: Props) {
    return (
        <nav className="pagination">
            <button onClick={handlePrev} disabled={!hasPrevious}>Previous</button>
            <span aria-live="polite">
                {page} / {totalPages}
            </span>
            <button onClick={handleNext} disabled={!hasNext}>Next</button>
        </nav>
    )
}