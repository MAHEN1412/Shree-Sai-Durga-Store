"use client";

export function PrintButton() {
  return (
    <button
      className="btn btn-primary"
      onClick={() => {
        if (navigator.userAgent.includes("SSDKiranaApp")) {
          alert("Printing works from a computer browser. On the phone, use 'Send bill on WhatsApp' from the order.");
          return;
        }
        window.print();
      }}
    >
      🖨 Print bill
    </button>
  );
}
