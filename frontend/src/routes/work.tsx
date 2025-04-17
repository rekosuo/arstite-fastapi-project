// work.tsx
import { Container, Heading, Image, Text, Box, VStack } from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import {
    Link as RouterLink,
    createFileRoute,
    useSearch
} from "@tanstack/react-router"
import { z } from "zod"

import { WorksService, type WorkPublic } from "@/client"
import PendingItems from "@/components/Pending/PendingItems"

const STATIC_BASE_URL = import.meta.env.VITE_STATIC_BASE_URL;

// Define the expected search parameters. In this case, we expect a string id.
const workDetailSearchSchema = z.object({
    id: z.string(),
})

// Define a dynamic route at /work/:id.
export const Route = createFileRoute("/work")({
    component: Work,
    // No search parameters for this route.
    validateSearch: (search) => workDetailSearchSchema.parse(search),
    // (Optional) You might validate params if desired.
});

function Work() {
    // useMatches returns an array of the matched routes.
    // The deepest (last) match should include the dynamic parameter.
    const search = useSearch({ from: Route.id })
    const { id } = workDetailSearchSchema.parse(search)

    // Fetch the full work details via the WorksService.
    const { data: work, isLoading, isError } = useQuery<WorkPublic>({
        queryKey: ["work", id],
        queryFn: () => WorksService.readWork({ id }),
    });

    if (isLoading) {
        return <PendingItems />;
    }

    if (isError || !work) {
        return (
            <Container py={12}>
                <Heading>Error</Heading>
                <Text>Unable to load work.</Text>
            </Container>
        );
    }

    return (
        <Container maxW="container.lg" py={12}>
            <Box display={["column", "row"]} gap={6}>
                <Box flexShrink={0}>
                    {/* Show the full-size image using work.url */}
                    <Image
                        src={`${STATIC_BASE_URL}/${work.url || "placeholder.png"}`}
                        alt={work.title}
                        borderRadius="md"
                        maxH="80vh"
                        objectFit="contain"
                    />
                </Box>
                <Heading mb={6}>{work.title}</Heading>
                <VStack align="start">
                    {work.description && (
                        <Box
                            borderWidth="1px"
                            borderRadius="md"
                            p={4}
                            maxH="200px"
                            overflowY="auto"
                            w="50%"
                        >
                            <Text fontSize="lg">
                                {work.description}
                            </Text>
                        </Box>
                    )}
                    <Text fontSize="md" color="gray.500">
                        By: {work.owner.username}
                    </Text>
                    {work.tags && work.tags.length > 0 && (
                        <Box>
                            <Text fontWeight="bold">Tags:</Text>
                            <Text>{work.tags.map((tag) => tag.name).join(", ")}</Text>
                        </Box>
                    )}
                </VStack>
            </Box>
            <Text>
                <RouterLink to="/browse" className="main-link">
                    Return
                </RouterLink>
            </Text>
        </Container>
    );
}

export default Work;