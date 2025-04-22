import { Container, Flex, Heading, Table } from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { z } from "zod"

import { type PaginatedResponse_TagPublic_, TagsService } from "@/client"
import AddTag from "@/components/Admin/AddTag"
import { TagActionsMenu } from "@/components/Common/TagActionsMenu"
import PendingItems from "@/components/Pending/PendingUsers"
import {
    PaginationItems,
    PaginationNextTrigger,
    PaginationPrevTrigger,
    PaginationRoot,
} from "@/components/ui/pagination.tsx"

const usersSearchSchema = z.object({
    page: z.number().catch(1),
})

const PER_PAGE = 20

function getUsersQueryOptions({ page }: { page: number }) {
    return {
        queryFn: () =>
            TagsService.readTags({ page, pageSize: PER_PAGE }),
        queryKey: ["tags", { page }],
    }
}

export const Route = createFileRoute("/_layout/tags")({
    component: Admin,
    validateSearch: (search) => usersSearchSchema.parse(search),
})

function TagsTable() {
    const navigate = useNavigate({ from: Route.fullPath })
    const { page } = Route.useSearch()

    const { data, isLoading, isPlaceholderData } = useQuery<PaginatedResponse_TagPublic_>({
        ...getUsersQueryOptions({ page }),
        placeholderData: (prevData) => prevData,
    })

    const setPage = (page: number) =>
        navigate({
            search: (prev: { [key: string]: string }) => ({ ...prev, page }),
        })

    const tags = data?.items ?? []
    const count = data?.total ?? 0

    if (isLoading) {
        return <PendingItems />
    }

    return (
        <>
            <Table.Root size={{ base: "sm", md: "md" }}>
                <Table.Header>
                    <Table.Row>
                        <Table.ColumnHeader w="sm">ID</Table.ColumnHeader>
                        <Table.ColumnHeader w="sm">Name</Table.ColumnHeader>
                        <Table.ColumnHeader w="sm">Actions</Table.ColumnHeader>
                    </Table.Row>
                </Table.Header>
                <Table.Body>
                    {tags.map((tag) => (
                        <Table.Row key={tag.id} opacity={isPlaceholderData ? 0.5 : 1}>
                            <Table.Cell truncate maxW="sm">
                                {tag.id}
                            </Table.Cell>
                            <Table.Cell color={!tag.name ? "gray" : "inherit"}>
                                {tag.name}
                            </Table.Cell>
                            <Table.Cell>
                                <TagActionsMenu
                                    tag={tag}
                                />
                            </Table.Cell>
                        </Table.Row>
                    ))}
                </Table.Body>
            </Table.Root>
            <Flex justifyContent="flex-end" mt={4}>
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

function Admin() {
    return (
        <Container maxW="full">
            <Heading size="lg" pt={12}>
                Tags Management
            </Heading>

            <AddTag />
            <TagsTable />
        </Container>
    )
}
