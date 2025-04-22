import {
  Container,
  EmptyState,
  Flex,
  Heading,
  Table,
  VStack,
  Image,
} from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { FiSearch } from "react-icons/fi"
import { z } from "zod"

import { type PaginatedResponse_WorkPublic_, WorksService } from "@/client"
import { ItemActionsMenu } from "@/components/Common/ItemActionsMenu"
import AddItem from "@/components/Items/AddItem"
import PendingItems from "@/components/Pending/PendingItems"
import {
  PaginationItems,
  PaginationNextTrigger,
  PaginationPrevTrigger,
  PaginationRoot,
} from "@/components/ui/pagination.tsx"

const itemsSearchSchema = z.object({
  page: z.number().catch(1),
})

const STATIC_BASE_URL = import.meta.env.VITE_STATIC_BASE_URL
const PER_PAGE = 20

function getItemsQueryOptions({ page }: { page: number }) {
  return {
    queryFn: () =>
      WorksService.readWorksMe({ page, pageSize: PER_PAGE }),
    queryKey: ["items", { page }],
  }
}

export const Route = createFileRoute("/_layout/items")({
  component: Items,
  validateSearch: (search) => itemsSearchSchema.parse(search),
})

function ItemsTable() {
  const navigate = useNavigate({ from: Route.fullPath })
  const { page } = Route.useSearch()

  const { data, isLoading, isPlaceholderData } = useQuery<PaginatedResponse_WorkPublic_>({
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
          <VStack textAlign="center">
            <EmptyState.Title>You don't have any works yet</EmptyState.Title>
            <EmptyState.Description>
              Add a new work to get started
            </EmptyState.Description>
          </VStack>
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
      <Table.Root size={{ base: "sm", md: "md" }}>
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader w="sm">Thumbnail</Table.ColumnHeader>
            <Table.ColumnHeader w="sm">Title</Table.ColumnHeader>
            <Table.ColumnHeader w="sm">Description</Table.ColumnHeader>
            <Table.ColumnHeader w="sm">Actions</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {works?.map((work) => (
            <Table.Row key={work.id} opacity={isPlaceholderData ? 0.5 : 1}>
              <Table.Cell truncate maxW="sm">
                <Image
                  boxSize="100px"
                  objectFit="cover"
                  borderRadius="md"
                  src={`${STATIC_BASE_URL}/${work.thumbnail_url}`}
                  alt={`Thumbnail for ${work.title}`}
                  cursor="pointer"
                  onClick={() => handleClick(work.id)}
                />
              </Table.Cell>
              <Table.Cell truncate maxW="sm">
                {work.title}
              </Table.Cell>
              <Table.Cell
                color={!work.description ? "gray" : "inherit"}
                truncate
                maxW="30%"
              >
                {work.description || "N/A"}
              </Table.Cell>
              <Table.Cell>
                <ItemActionsMenu item={work} />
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

function Items() {
  return (
    <Container maxW="full">
      <Heading size="lg" pt={12}>
        Works Management
      </Heading>
      <AddItem />
      <ItemsTable />
    </Container>
  )
}
