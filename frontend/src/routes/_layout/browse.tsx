import {
    Box,
    Container,
    EmptyState,
    Flex,
    Grid,
    Heading,
    Image,
    Text,
} from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { FiSearch } from "react-icons/fi"
import { z } from "zod"

import {
    type PaginatedResponse_WorkPublic_,
    WorksService,
} from "@/client"
import PendingItems from "@/components/Pending/PendingItems"
import {
    PaginationItems,
    PaginationNextTrigger,
    PaginationPrevTrigger,
    PaginationRoot,
} from "@/components/ui/pagination"

const STATIC_BASE_URL = "http://static.localhost"

const itemsSearchSchema = z.object({
    page: z.number().catch(1),
})

const PER_PAGE = 20

function getItemsQueryOptions({ page }: { page: number }) {
    return {
        queryFn: () => WorksService.readWorks({ page, pageSize: PER_PAGE }),
        queryKey: ["items", { page }],
    }
}

export const Route = createFileRoute("/_layout/browse")({
    component: BrowseWorks,
    validateSearch: (search) => itemsSearchSchema.parse(search),
})

function BrowseWorksTable() {
    const navigate = useNavigate({ from: Route.fullPath })
    const { page } = Route.useSearch()

    const { data, isLoading, isPlaceholderData } =
        useQuery<PaginatedResponse_WorkPublic_>({
            ...getItemsQueryOptions({ page }),
            placeholderData: (prevData) => prevData,
        })

    const setPage = (page: number) =>
        navigate({
            search: (prev: { [key: string]: string }) => ({ ...prev, page }),
        })

    const works = data?.items ?? []
    const count = data?.total ?? 0

    if (isLoading) {
        return <PendingItems />
    }

    if (works.length === 0) {
        return (
            <EmptyState.Root>
                <EmptyState.Content>
                    <EmptyState.Indicator>
                        <FiSearch />
                    </EmptyState.Indicator>
                    <Text>No works have been uploaded yet. Check back later.</Text>
                </EmptyState.Content>
            </EmptyState.Root>
        )
    }

    // Function to handle clicking on a thumbnail.
    const handleClick = (id: string) => {
        // Navigate to the new route; we pass the work id as a search parameter.
        navigate({
            to: `/work`, search: { id }
        })
    }

    return (
        <>
            <Grid
                templateColumns={{
                    base: "repeat(1, 1fr)",
                    sm: "repeat(2, 1fr)",
                    md: "repeat(3, 1fr)",
                    lg: "repeat(4, 1fr)",
                }}
                gap={6}
                mt={6}
            >
                {works.map((work) => (
                    <Box
                        key={work.id}
                        bg="gray.900"
                        p={3}
                        borderRadius="lg"
                        opacity={isPlaceholderData ? 0.5 : 1}
                        display="flex"
                        flexDirection="column"
                        gap={2}
                        cursor="pointer"
                        onClick={() => handleClick(work.id)}
                    >
                        <Image
                            src={`${STATIC_BASE_URL}/${work.thumbnail_url || "placeholder.png"}`}
                            alt={work.title ?? "work"}
                            objectFit="cover"
                            w="full"
                            aspectRatio={1}
                            borderRadius="md"
                        />
                        <Text fontWeight="bold" truncate>
                            {work.title || "Untitled"}
                        </Text>
                        <Text fontSize="sm" color="gray.400" truncate>
                            {work.owner?.username || "Unknown"}
                        </Text>
                    </Box>
                ))}
            </Grid>

            <Flex justifyContent="center" mt={6}>
                <PaginationRoot
                    count={count}
                    pageSize={PER_PAGE}
                    onPageChange={({ page }) => setPage(page)}
                >
                    <Flex>
                        <PaginationPrevTrigger />
                        <PaginationItems />
                        <PaginationNextTrigger />
                    </Flex>
                </PaginationRoot>
            </Flex>
        </>
    )
}

function BrowseWorks() {
    return (
        <Container maxW="full">
            <Heading size="lg" pt={12}>
                Browse Works
            </Heading>
            <BrowseWorksTable />
        </Container>
    )
}

export default BrowseWorks