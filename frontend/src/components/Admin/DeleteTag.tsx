import { Button, DialogTitle, Text } from "@chakra-ui/react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { FiTrash2 } from "react-icons/fi"

import { TagsService } from "@/client"
import {
    DialogActionTrigger,
    DialogBody,
    DialogCloseTrigger,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogRoot,
    DialogTrigger,
} from "@/components/ui/dialog"
import useCustomToast from "@/hooks/useCustomToast"

const DeleteTag = ({ id }: { id: string }) => {
    const [isOpen, setIsOpen] = useState(false)
    const queryClient = useQueryClient()
    const { showSuccessToast, showErrorToast } = useCustomToast()
    const {
        handleSubmit,
        formState: { isSubmitting },
    } = useForm()

    // Mutation that calls the TagsService.deleteTag endpoint
    const mutation = useMutation({
        mutationFn: (tagId: string) => TagsService.deleteTag({ id: tagId }),
        onSuccess: () => {
            showSuccessToast("Tag deleted successfully.")
            setIsOpen(false)
        },
        onError: () => {
            showErrorToast("An error occurred while deleting the tag.")
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ["tags"] })
        },
    })

    const onSubmit = () => {
        mutation.mutate(id)
    }

    return (
        <DialogRoot
            size={{ base: "xs", md: "md" }}
            placement="center"
            role="alertdialog"
            open={isOpen}
            onOpenChange={({ open }) => setIsOpen(open)}
        >
            <DialogTrigger asChild>
                <Button variant="ghost" size="sm" colorScheme="red">
                    <FiTrash2 fontSize="16px" />
                    Delete Tag
                </Button>
            </DialogTrigger>

            <DialogContent>
                <form onSubmit={handleSubmit(onSubmit)}>
                    <DialogHeader>
                        <DialogTitle>Delete Tag</DialogTitle>
                    </DialogHeader>

                    <DialogBody>
                        <Text mb={4}>
                            Deleting this tag cannot be undone. Are you sure you want to
                            permanently remove it?
                        </Text>
                    </DialogBody>

                    <DialogFooter gap={2}>
                        <DialogActionTrigger asChild>
                            <Button
                                variant="subtle"
                                colorScheme="gray"
                                disabled={isSubmitting}
                            >
                                Cancel
                            </Button>
                        </DialogActionTrigger>
                        <Button
                            variant="solid"
                            colorScheme="red"
                            type="submit"
                            loading={isSubmitting}
                        >
                            Delete Tag
                        </Button>
                    </DialogFooter>

                    <DialogCloseTrigger />
                </form>
            </DialogContent>
        </DialogRoot>
    )
}

export default DeleteTag
