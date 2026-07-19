import React from "react";

/**
 * The page's signature element: a rotated "rubber stamp" mark, the way a
 * wire desk would mark a story VERIFIED / DISPUTED before it runs.
 */
export default function VerdictStamp({ label }) {
  const isReal = label === "Real";
  const stampText = isReal ? "VERIFIED" : "DISPUTED";
  const cls = isReal ? "stamp stamp--verified" : "stamp stamp--disputed";
  return (
    <div className={cls} aria-hidden="true">
      {stampText}
    </div>
  );
}
