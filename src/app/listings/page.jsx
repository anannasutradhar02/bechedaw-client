import ListingsSection from "@/components/ListingsSection";

export const metadata = {
    title: "Browse Listings | Bechedaw.com",
};

export default function ListingsPage() {
    return <ListingsSection showFilters={true} limit={9} />;
}