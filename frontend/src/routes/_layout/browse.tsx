import {
    Box,
    chakra,
    Container,
    EmptyState,
    Flex,
    Grid,
    Heading,
    Image,
    Input,
    Text,
    Button,
} from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { FiSearch } from "react-icons/fi"
import { z } from "zod"
import { useState, useRef, useEffect } from "react"

const ChakraSelect = chakra("select")

import {
    type PaginatedResponse_WorkPublic_,
    type WorksSearchWorksData,
    WorksService,
} from "@/client"
import PendingItems from "@/components/Pending/PendingItems"
import {
    PaginationItems,
    PaginationNextTrigger,
    PaginationPrevTrigger,
    PaginationRoot,
} from "@/components/ui/pagination"

const STATIC_BASE_URL = import.meta.env.VITE_STATIC_BASE_URL as string

// 1) Extend search schema
const itemsSearchSchema = z.object({
    page: z.coerce.number().catch(1),
    searchType: z
        .enum(["title", "creator", "tags"])
        .optional()
        .default("title"),
    searchTerm: z.string().optional().default(""),
})

const PER_PAGE = 20

// 2) Build query options based on search params
function getItemsQueryOptions({
    page,
    searchType,
    searchTerm,
}: {
    page: number
    searchType: "title" | "creator" | "tags"
    searchTerm: string
}) {
    const baseRead = () => WorksService.readWorks({ page, pageSize: PER_PAGE })

    if (!searchTerm) {
        return {
            queryFn: baseRead,
            queryKey: ["items", { page }],
        }
    }

    const filters: WorksSearchWorksData = {
        page,
        pageSize: PER_PAGE,
    }
    if (searchType === "title") {
        filters.title = searchTerm
    } else if (searchType === "creator") {
        filters.creator = searchTerm
    } else if (searchType === "tags") {
        // Split comma-separated tags and trim whitespace
        const tagArray = searchTerm.split(",").map(tag => tag.trim()).filter(Boolean)
        filters.tags = tagArray
    }

    return {
        queryFn: () => WorksService.searchWorks(filters),
        queryKey: ["items", { page, searchType, searchTerm }],
    }
}

export const Route = createFileRoute("/_layout/browse")({
    component: BrowseWorks,
    validateSearch: (search) => itemsSearchSchema.parse(search),
})

function BrowseWorksTable() {
    const navigate = useNavigate({ from: Route.fullPath })
    const { page, searchType, searchTerm } = Route.useSearch()
    const [inputValue, setInputValue] = useState(searchTerm)
    const inputRef = useRef(null);

    const { data, isLoading, isPlaceholderData } = useQuery<
        PaginatedResponse_WorkPublic_
    >({
        ...getItemsQueryOptions({ page, searchType, searchTerm }),
        placeholderData: (prev) => prev,
    })

    // Update local input value when URL search term changes
    useEffect(() => {
        setInputValue(searchTerm);
    }, [searchTerm])

    const setPage = (newPage: number) =>
        navigate({
            search: (prev: Record<string, string>) => ({
                ...prev,
                page: String(newPage),
            }),
        })


    const onSearchTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        navigate({
            search: (prev: Record<string, string>) => ({
                ...prev,
                searchType: e.target.value,
                searchTerm: "",
                page: "1",
            }),
        })
        setInputValue("")
    }

    const onSearchTermChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setInputValue(e.target.value)
    }

    const handleSearch = () => {
        navigate({
            search: (prev: Record<string, string>) => ({
                ...prev,
                searchTerm: inputValue,
                page: "1",
            }),
        })
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            handleSearch()
        }
    }

    const getPlaceholderText = () => {
        if (searchType === "tags") {
            return "Search by tags (comma-separated)..."
        }
        return `Search by ${searchType}...`
    }

    const SearchBarJSX = (
        <Flex gap={2} mb={4} align="center">
            <ChakraSelect
                w="160px"
                value={searchType}
                onChange={onSearchTypeChange}
                border="1px solid"
                borderColor="gray.200"
                borderRadius="md"
                p={2}
            >
                <option value="title">Work Name</option>
                <option value="creator">Creator</option>
                <option value="tags">Tags</option>
            </ChakraSelect>
            <Input
                ref={inputRef}
                placeholder={getPlaceholderText()}
                value={inputValue}
                onChange={onSearchTermChange}
                onKeyDown={handleKeyDown}
            />
            <Button
                onClick={handleSearch}
            >
                Search
            </Button>
        </Flex>
    )


    const works = data?.items ?? []
    const count = data?.total ?? 0

    if (isLoading) {
        return (
            <>
                {SearchBarJSX}
                <PendingItems />
            </>
        )
    }

    if (works.length === 0) {
        return (
            <>
                {SearchBarJSX}
                <EmptyState.Root>
                    <EmptyState.Content>
                        <EmptyState.Indicator>
                            <FiSearch />
                        </EmptyState.Indicator>
                        <Text>No works found.</Text>
                    </EmptyState.Content>
                </EmptyState.Root>
            </>
        )
    }

    const handleClick = (id: string) =>
        navigate({ to: "/work", search: { id } })

    return (
        <>
            <Flex gap={2} mb={4} align="center">
                <ChakraSelect
                    w="160px"
                    value={searchType}
                    onChange={onSearchTypeChange}
                    border="1px solid"
                    borderColor="gray.200"
                    borderRadius="md"
                    p={2}
                >
                    <option value="title">Work Name</option>
                    <option value="creator">Creator</option>
                    <option value="tags">Tags</option>
                </ChakraSelect>
                <Input
                    placeholder={getPlaceholderText()}
                    value={inputValue}
                    onChange={onSearchTermChange}
                    onKeyDown={handleKeyDown}
                />
                <Button
                    onClick={handleSearch}
                >
                    Search
                </Button>
            </Flex>

            <Grid
                templateColumns={{
                    base: "repeat(1, 1fr)",
                    sm: "repeat(2, 1fr)",
                    md: "repeat(3, 1fr)",
                    lg: "repeat(4, 1fr)",
                }}
                gap={6}
            >
                {works.map((work) => (
                    <Box
                        key={work.id}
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
                            src={`${STATIC_BASE_URL}/${work.thumbnail_url ?? "placeholder.png"}`}
                            alt={work.title ?? "work"}
                            objectFit="cover"
                            w="full"
                            aspectRatio={1}
                            borderRadius="md"
                        />
                        <Text fontWeight="bold" maxLines={1}>
                            {work.title || "Untitled"}
                        </Text>
                        <Text fontSize="sm" color="gray.400" maxLines={1}>
                            {work.owner?.username || "Unknown"}
                        </Text>
                    </Box>
                ))}
            </Grid>

            <Flex justifyContent="center" mt={6}>
                <PaginationRoot
                    count={count}
                    pageSize={PER_PAGE}
                    onPageChange={({ page: newPage }) => setPage(newPage)}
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