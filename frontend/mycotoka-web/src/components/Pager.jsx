export const PAGE_SIZE = 6

export default function Pager({ shown, total, noun, page, pages, onPage }) {
  return (
    <div className="pgr">
      <span className="mu">
        Showing {shown} of {total} {noun}
      </span>
      <span className="pgr-b">
        <button type="button" className="bo" disabled={page <= 0} onClick={() => onPage(page - 1)}>
          Previous
        </button>
        <button type="button" className="bo" disabled={page >= pages - 1} onClick={() => onPage(page + 1)}>
          Next
        </button>
      </span>
    </div>
  )
}
